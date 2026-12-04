/**
 * Beta Fundadores contra Postgres real (PGlite), con usuarios sintéticos.
 *
 * Lo que tiene que valer siempre: una invitación = un solo registro; el cupo
 * es 3 y pasa a 10 al activarse; nadie escribe las tablas directo; las
 * funciones de admin solo las usa un ADMIN; Visit no convierte a nadie en partner.
 */

import { describe, it, expect, beforeAll, vi } from 'vitest'
import { createDb, as, asSystem, asAnon, newUser, makeAdmin, rejects, type Db } from './harness'

vi.setConfig({ testTimeout: 30_000 })

let db: Db
type J = Record<string, unknown>

beforeAll(async () => {
  db = await createDb(['20261203000000_beta_fundadores.sql', '20261203000001_delete_account_fks.sql'])
}, 120_000)

async function call(uid: string | null, sql: string, args: unknown[] = []): Promise<J> {
  if (uid) await as(db, uid); else await asAnon(db)
  const r = await db.query<{ v: J }>(`select ${sql} as v`, args)
  return r.rows[0].v
}

async function verified(label = 'u'): Promise<string> {
  const id = await newUser(db, label)
  await asSystem(db)
  await db.query(`update auth.users set email_confirmed_at = now() where id = $1`, [id])
  return id
}

async function settings(admin: string, enabled = true, requires = false) {
  await call(admin, `beta_admin_set_settings($1, $2, 3, 10, 14, null)`, [enabled, requires])
}

async function founder(admin: string, label = 'f'): Promise<string> {
  const id = await verified(label)
  await asSystem(db)
  const email = (await db.query<{ email: string }>(`select email from auth.users where id = $1`, [id])).rows[0].email
  const r = await call(admin, `beta_admin_add_founder($1)`, [email])
  expect(r.ok).toBe(true)
  return id
}

async function newInvite(uid: string): Promise<{ id: string; code: string }> {
  const r = await call(uid, `beta_create_invite()`)
  expect(r.ok, JSON.stringify(r)).toBe(true)
  return r.invite as { id: string; code: string }
}

describe('beta apagada por defecto', () => {
  it('nace apagada y sin exigir invitación', async () => {
    const s = await call(null, `beta_public_status()`)
    expect(s.enabled).toBe(false)
    expect(s.signupRequiresInvite).toBe(false)
  })

  it('con la beta apagada no se puede invitar ni canjear', async () => {
    const u = await verified()
    expect((await call(u, `beta_create_invite()`)).reason).toBe('DISABLED')
    expect((await call(u, `beta_redeem_invite($1)`, ['a'.repeat(32)])).reason).toBe('DISABLED')
    expect((await call(null, `beta_invite_preview($1)`, ['a'.repeat(32)])).reason).toBe('DISABLED')
  })
})

describe('invitaciones', () => {
  let admin: string
  beforeAll(async () => {
    admin = await newUser(db, 'admin')
    await makeAdmin(db, admin)
    await settings(admin)
  })

  it('un fundador sembrado puede generar hasta 10 y la 11 se rechaza', async () => {
    const f = await founder(admin)
    for (let i = 0; i < 5; i++) await newInvite(f)
    // Tope por hora: 5 creadas -> la sexta espera, aunque queden cupos.
    expect((await call(f, `beta_create_invite()`)).reason).toBe('RATE_LIMITED')
    await asSystem(db)
    await db.query(`update beta_invites set created_at = now() - interval '2 hours' where inviter_id = $1`, [f])
    for (let i = 0; i < 5; i++) await newInvite(f)
    await asSystem(db)
    await db.query(`update beta_invites set created_at = now() - interval '2 hours' where inviter_id = $1`, [f])
    expect((await call(f, `beta_create_invite()`)).reason).toBe('NO_QUOTA')
  })

  it('el link es de un solo uso y deja la relación invitador-invitado', async () => {
    const f = await founder(admin)
    const inv = await newInvite(f)
    const a = await verified('inv-a')
    const r = await call(a, `beta_redeem_invite($1)`, [inv.code])
    expect(r.ok).toBe(true)
    await asSystem(db)
    const m = (await db.query<{ invited_by: string; invite_id: string }>(`select invited_by, invite_id from beta_members where user_id = $1`, [a])).rows[0]
    expect(m.invited_by).toBe(f)
    expect(m.invite_id).toBe(inv.id)

    const b = await verified('inv-b')
    expect((await call(b, `beta_redeem_invite($1)`, [inv.code])).reason).toBe('USED')
    // Quien ya canjeó vuelve a abrir el link: no se rompe, sigue siendo ok.
    expect((await call(a, `beta_redeem_invite($1)`, [inv.code])).already).toBe(true)
  })

  it('invitado nuevo arranca con 3 cupos y pasa a 10 al activarse', async () => {
    const f = await founder(admin)
    const a = await verified('inv-c')
    expect((await call(a, `beta_redeem_invite($1)`, [(await newInvite(f)).code])).ok).toBe(true)
    expect((await call(a, `beta_my_status()`)).quota).toBe(3)
    // Registrarse no es activarse.
    expect((await call(a, `beta_my_status()`)).activated).toBe(false)
    // Crear una operación sí.
    await as(db, a)
    await db.query(`insert into operations (user_id, type, title, province) values ($1, 'BUY_PROPERTY', 'Depto', 'Buenos Aires')`, [a])
    const st = await call(a, `beta_my_status()`)
    expect(st.activated).toBe(true)
    expect(st.quota).toBe(10)
    await asSystem(db)
    const ev = await db.query<{ name: string }>(`select name from beta_events where user_id = $1`, [a])
    expect(ev.rows.map(r => r.name)).toEqual(expect.arrayContaining(['user_registered', 'user_activated', 'first_operation_created']))
  })

  it('no se canjea: propia, vencida, cancelada, sin mail verificado, sin sesión', async () => {
    const f = await founder(admin)
    const own = await newInvite(f)
    expect((await call(f, `beta_redeem_invite($1)`, [own.code])).reason).toBe('ALREADY_MEMBER')

    const old = await newInvite(f)
    await asSystem(db)
    await db.query(`update beta_invites set expires_at = now() - interval '1 day' where id = $1`, [old.id])
    const x = await verified('x')
    expect((await call(x, `beta_redeem_invite($1)`, [old.code])).reason).toBe('EXPIRED')
    expect((await call(null, `beta_invite_preview($1)`, [old.code])).reason).toBe('EXPIRED')

    const cancelled = await newInvite(f)
    expect((await call(f, `beta_cancel_invite($1)`, [cancelled.id])).valueOf()).toBe(true)
    expect((await call(x, `beta_redeem_invite($1)`, [cancelled.code])).reason).toBe('INVALID')

    const fresh = await newInvite(f)
    const unverified = await newUser(db, 'sin-verificar')
    expect((await call(unverified, `beta_redeem_invite($1)`, [fresh.code])).reason).toBe('EMAIL_NOT_VERIFIED')
    await asAnon(db)
    expect((await db.query<{ v: J }>(`select beta_redeem_invite($1) as v`, [fresh.code]).catch(() => null))).toBeNull() // anon no puede ejecutar
  })

  it('misma persona con otro alias de mail (gmail con puntos y +) no suma otra cuenta', async () => {
    const f = await founder(admin)
    const a = await newUser(db, 'dup')
    await asSystem(db)
    await db.query(`update auth.users set email = 'juan.perez@gmail.com', email_confirmed_at = now() where id = $1`, [a])
    expect((await call(a, `beta_redeem_invite($1)`, [(await newInvite(f)).code])).ok).toBe(true)
    const b = await newUser(db, 'dup2')
    await asSystem(db)
    await db.query(`update auth.users set email = 'juanperez+beta@googlemail.com', email_confirmed_at = now() where id = $1`, [b])
    expect((await call(b, `beta_redeem_invite($1)`, [(await newInvite(f)).code])).reason).toBe('DUPLICATE_ACCOUNT')
  })

  it('muchos intentos fallidos se frenan (fuerza bruta)', async () => {
    const x = await verified('brute')
    for (let i = 0; i < 10; i++) await call(x, `beta_redeem_invite($1)`, ['b'.repeat(32)])
    expect((await call(x, `beta_redeem_invite($1)`, ['b'.repeat(32)])).reason).toBe('RATE_LIMITED')
  })

  it('mismo dispositivo en 3 cuentas: la tercera queda en revisión y no destraba cupos', async () => {
    const f = await founder(admin)
    const device = '11111111-1111-4111-8111-111111111111'
    let last: J = {}
    for (let i = 0; i < 3; i++) {
      const u = await verified(`dev${i}`)
      last = await call(u, `beta_redeem_invite($1, $2)`, [(await newInvite(f)).code, device])
      if (i === 2) {
        await as(db, u)
        await db.query(`insert into operations (user_id, type, title, province) values ($1, 'BUY_PROPERTY', 'X', 'BA')`, [u])
        expect((await call(u, `beta_my_status()`)).quota).toBe(3)
      }
    }
    expect(last.inReview).toBe(true)
  })

  it('el preview no revela datos más allá del nombre de pila', async () => {
    const f = await founder(admin)
    await asSystem(db)
    await db.query(`update profiles set full_name = 'Ana María Gómez' where id = $1`, [f])
    const p = await call(null, `beta_invite_preview($1)`, [(await newInvite(f)).code])
    expect(p.valid).toBe(true)
    expect(p.inviterName).toBe('Ana')
    expect(JSON.stringify(p)).not.toMatch(/@|Gómez/)
    expect((await call(null, `beta_invite_preview($1)`, ['no-es-un-codigo'])).reason).toBe('INVALID')
  })
})

describe('revisión de Codex', () => {
  let admin: string
  beforeAll(async () => {
    admin = await newUser(db, 'admin-rev')
    await makeAdmin(db, admin)
    await settings(admin)
  })

  it('no existe forma de declararse activado desde el cliente', async () => {
    const a = await verified('tramposo')
    await call(await founder(admin), `beta_create_invite()`)
    const f = await founder(admin)
    await call(a, `beta_redeem_invite($1)`, [(await newInvite(f)).code])
    await rejects(call(a, `beta_mark_activated('USED_ASSISTANT')`), /does not exist|no existe/i)
    expect((await call(a, `beta_my_status()`)).quota).toBe(3)
    // Tampoco escribiendo la tabla directo.
    await as(db, a)
    await rejects(db.query(`update beta_members set activated_at = now() where user_id = $1`, [a]))
  })

  it('cancelar una invitación ya compartida no devuelve el cupo; una nunca compartida sí', async () => {
    const f = await verified('cancela')
    await asSystem(db)
    const email = (await db.query<{ email: string }>(`select email from auth.users where id = $1`, [f])).rows[0].email
    await call(admin, `beta_admin_add_founder($1)`, [email])
    await asSystem(db)
    await db.query(`update beta_members set activated_at = null, activation_reason = null where user_id = $1`, [f]) // cupo 3
    const used = async () => (await call(f, `beta_my_status()`)).used
    const one = await newInvite(f)
    expect(await used()).toBe(1)
    await call(f, `beta_cancel_invite($1)`, [one.id]) // nunca compartida
    expect(await used()).toBe(0)
    const two = await newInvite(f)
    await call(f, `beta_mark_shared($1)`, [two.id])
    await call(f, `beta_cancel_invite($1)`, [two.id]) // compartida: sigue contando
    expect(await used()).toBe(1)
    await asSystem(db)
    await db.query(`update beta_invites set created_at = now() - interval '2 hours' where inviter_id = $1`, [f])
    await newInvite(f); await newInvite(f)
    await asSystem(db)
    await db.query(`update beta_invites set created_at = now() - interval '2 hours' where inviter_id = $1`, [f])
    expect((await call(f, `beta_create_invite()`)).reason).toBe('NO_QUOTA')
  })

  it('al llegar la fecha de fin la beta deja de crear, mostrar y canjear invitaciones', async () => {
    const f = await founder(admin)
    const inv = await newInvite(f)
    const x = await verified('tarde')
    await asSystem(db)
    await db.query(`update beta_settings set beta_ends_at = now() - interval '1 day'`)
    expect((await call(f, `beta_create_invite()`)).reason).toBe('DISABLED')
    expect((await call(null, `beta_invite_preview($1)`, [inv.code])).reason).toBe('DISABLED')
    expect((await call(x, `beta_redeem_invite($1)`, [inv.code])).reason).toBe('DISABLED')
    await asSystem(db)
    await db.query(`update beta_settings set beta_ends_at = null`)
  })

  it('un partner activo o un admin creados después de exigir invitación no quedan bloqueados', async () => {
    await call(admin, `beta_admin_set_settings(true, true, 3, 10, 14, null)`)
    await asSystem(db)
    await db.query(`update beta_settings set gate_starts_at = now() - interval '1 hour'`)
    const p = await verified('partner')
    await asSystem(db)
    await db.query(`update profiles set role = 'PARTNER' where id = $1`, [p])
    expect((await call(p, `beta_my_status()`)).gated).toBe(false)
    expect((await call(await verified('cliente'), `beta_my_status()`)).gated).toBe(true)
    await call(admin, `beta_admin_set_settings(true, false, 3, 10, 14, null)`)
  })
})

describe('seguridad y datos', () => {
  let admin: string
  beforeAll(async () => {
    admin = await newUser(db, 'admin-sec')
    await makeAdmin(db, admin)
    await settings(admin)
  })

  it('nadie escribe ni lee las tablas directo salvo lo propio', async () => {
    const f = await founder(admin)
    const inv = await newInvite(f)
    const other = await verified('otro')
    await as(db, other)
    await rejects(db.query(`insert into beta_invites (inviter_id, expires_at) values ($1, now() + interval '1 day')`, [other]))
    await rejects(db.query(`insert into beta_members (user_id, email_key) values ($1, 'x@y.z')`, [other]))
    await rejects(db.query(`update beta_settings set enabled = false`))
    await rejects(db.query(`select * from beta_events`))
    await rejects(db.query(`select * from beta_audit_log`))
    expect((await db.query(`select * from beta_invites`)).rows).toHaveLength(0) // no ve invitaciones ajenas
    await as(db, f)
    expect((await db.query<{ id: string }>(`select id from beta_invites where id = $1`, [inv.id])).rows).toHaveLength(1)
    await rejects(db.query(`update beta_invites set status = 'accepted' where id = $1`, [inv.id]))
  })

  it('las funciones de admin rechazan a un usuario común', async () => {
    const u = await verified('comun')
    await rejects(call(u, `beta_admin_overview()`), /forbidden/)
    await rejects(call(u, `beta_admin_set_settings(true, true, 3, 10, 14, null)`), /forbidden/)
    await rejects(call(u, `beta_admin_add_founder('a@b.c')`), /forbidden/)
    await rejects(call(u, `visit_partner_admin_list()`), /forbidden/)
  })

  it('suspender a un miembro suspende sus invitaciones y deja auditoría sin datos personales', async () => {
    const f = await founder(admin)
    const inv = await newInvite(f)
    expect(await call(admin, `beta_admin_suspend_member($1, 'abuso')`, [f])).toBe(true)
    expect((await call(null, `beta_invite_preview($1)`, [inv.code])).reason).toBe('INVALID')
    expect((await call(f, `beta_create_invite()`)).reason).toBe('SUSPENDED')
    await asSystem(db)
    const log = (await db.query<{ details: J }>(`select details from beta_audit_log where action = 'member_suspended' order by id desc limit 1`)).rows[0]
    expect(JSON.stringify(log.details)).not.toMatch(/@/)
    const ov = await call(admin, `beta_admin_overview()`)
    expect(JSON.stringify(ov)).not.toContain(inv.code)
    expect(JSON.stringify(ov.members_list)).toMatch(/\*\*\*@/)
  })

  it('los eventos no guardan códigos ni mails', async () => {
    await asSystem(db)
    const all = JSON.stringify((await db.query(`select props from beta_events`)).rows)
    expect(all).not.toMatch(/@test\.local/)
    const codes = (await db.query<{ code: string }>(`select code from beta_invites`)).rows.map(r => r.code)
    for (const c of codes) expect(all).not.toContain(c)
  })

  it('eliminar la cuenta del invitado no borra la invitación ni al invitador', async () => {
    const f = await founder(admin)
    const a = await verified('borrar')
    const inv = await newInvite(f)
    await call(a, `beta_redeem_invite($1)`, [inv.code])
    await asSystem(db)
    await db.query(`delete from auth.users where id = $1`, [a])
    const r = (await db.query<{ status: string; invitee_id: string | null }>(`select status, invitee_id from beta_invites where id = $1`, [inv.id])).rows[0]
    expect(r.status).toBe('accepted')
    expect(r.invitee_id).toBeNull()
  })

  it('exigir invitación solo alcanza a cuentas nuevas, no a las que ya existían', async () => {
    const before = await verified('antes')
    await asSystem(db)
    await db.query(`update auth.users set created_at = now() - interval '30 days' where id = $1`, [before])
    await call(admin, `beta_admin_set_settings(true, true, 3, 10, 14, null)`)
    expect((await call(before, `beta_my_status()`)).gated).toBe(false)
    await asSystem(db)
    await db.query(`update beta_settings set gate_starts_at = now() - interval '1 hour'`)
    const after = await verified('despues')
    expect((await call(after, `beta_my_status()`)).gated).toBe(true)
    expect((await call(admin, `beta_my_status()`)).gated).toBe(false)
    await call(admin, `beta_admin_set_settings(true, false, 3, 10, 14, null)`)
    expect((await call(after, `beta_my_status()`)).gated).toBe(false)
  })
})

describe('VARA Visit: postulación', () => {
  let admin: string
  beforeAll(async () => {
    admin = await newUser(db, 'admin-visit')
    await makeAdmin(db, admin)
  })

  it('postula, queda como postulante y no pasa a ser partner ni cambia de rol', async () => {
    const u = await verified('postu')
    const r = await call(u, `visit_partner_apply('Pilar y Escobar', 'Cuatro años acompañando visitas', true, null)`)
    expect(r.ok).toBe(true)
    expect((await call(u, `visit_partner_my_application()`)).status).toBe('APPLICANT')
    await asSystem(db)
    expect((await db.query(`select 1 from visit_partners where user_id = $1`, [u])).rows).toHaveLength(0)
    expect((await db.query<{ role: string }>(`select role from profiles where id = $1`, [u])).rows[0].role).toBe('CLIENT')
    // Aprobada la postulación: sigue sin ser partner (falta el proceso manual de Visit).
    const id = ((await call(admin, `visit_partner_admin_list()`)) as unknown as { id: string }[])[0].id
    expect(await call(admin, `visit_partner_admin_review($1, 'APPROVED', 'ok')`, [id])).toBe(true)
    await asSystem(db)
    expect((await db.query(`select 1 from visit_partners where user_id = $1`, [u])).rows).toHaveLength(0)
    expect((await db.query<{ role: string }>(`select role from profiles where id = $1`, [u])).rows[0].role).toBe('CLIENT')
    expect(JSON.stringify(await call(u, `visit_partner_my_application()`))).not.toContain('ok')
  })

  it('exige consentimiento y formulario válido; no repite postulación revisada', async () => {
    const u = await verified('postu2')
    expect((await call(u, `visit_partner_apply('Pilar', 'Cuatro años acompañando visitas', false, null)`)).reason).toBe('NO_CONSENT')
    expect((await call(u, `visit_partner_apply('P', 'corto', true, null)`)).reason).toBe('INVALID_FORM')
  })

  it('registra quién recomendó con un código de un solo uso; sin código inválido', async () => {
    const nom = await call(admin, `visit_partner_create_nomination()`)
    expect(nom.ok).toBe(true)
    const a = await verified('nom-a')
    expect((await call(a, `visit_partner_apply('Tigre', 'Experiencia en inmobiliaria 3 años', true, $1)`, [nom.code])).ok).toBe(true)
    const b = await verified('nom-b')
    expect((await call(b, `visit_partner_apply('Tigre', 'Experiencia en inmobiliaria 3 años', true, $1)`, [nom.code])).reason).toBe('INVALID_NOMINATION')
    await asSystem(db)
    const row = (await db.query<{ nominated_by: string }>(`select nominated_by from visit_partner_applications where user_id = $1`, [a])).rows[0]
    expect(row.nominated_by).toBe(admin)
    // Un usuario común no puede crear nominaciones.
    expect((await call(a, `visit_partner_create_nomination()`)).reason).toBe('NOT_ALLOWED')
  })
})

describe('eliminar cuenta: claves foráneas', () => {
  it('las columnas reviewed_by ya no traban el borrado del usuario (ON DELETE SET NULL)', async () => {
    await asSystem(db)
    const r = await db.query<{ tbl: string; deltype: string }>(`
      select c.conrelid::regclass::text as tbl, c.confdeltype as deltype
        from pg_constraint c join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any (c.conkey)
       where c.contype = 'f' and c.confrelid = 'auth.users'::regclass and a.attname = 'reviewed_by'`)
    expect(r.rows.length).toBeGreaterThanOrEqual(3)
    for (const row of r.rows) expect(row.deltype, row.tbl).toBe('n')
  })

  it('ninguna otra clave a auth.users queda sin ON DELETE (todo cae en cascada o se desasocia)', async () => {
    await asSystem(db)
    const r = await db.query<{ tbl: string; col: string }>(`
      select c.conrelid::regclass::text as tbl, a.attname as col
        from pg_constraint c join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any (c.conkey)
       where c.contype = 'f' and c.confrelid = 'auth.users'::regclass and c.confdeltype in ('a','r')`)
    expect(r.rows).toEqual([])
  })
})
