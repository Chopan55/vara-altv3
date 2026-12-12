/**
 * Email de un aviso del alta del partner. Texto plano y HTML mínimo, sin imágenes ni seguimiento.
 * Puro: se testea sin red.
 */

export interface NoticeForEmail {
  title: string
  body: string
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export function buildNoticeEmail(n: NoticeForEmail, appUrl: string): { subject: string; text: string; html: string } {
  const portal = `${appUrl.replace(/\/$/, '')}/partner`
  const subject = `VARA Visit: ${n.title}`
  const text = `${n.title}\n\n${n.body}\n\nMirá tu alta en ${portal}\n\nVARA Visit`
  const html = `<!doctype html><html lang="es"><body style="font-family:system-ui,sans-serif;color:#1a1a2e;max-width:520px;margin:0 auto;padding:24px">
<p style="font-size:12px;font-weight:700;color:#0f766e;margin:0">VARA Visit</p>
<h1 style="font-size:20px;margin:8px 0 12px">${esc(n.title)}</h1>
<p style="font-size:15px;line-height:1.5;margin:0 0 20px">${esc(n.body)}</p>
<p style="margin:0"><a href="${esc(portal)}" style="display:inline-block;background:#f5c84c;color:#1a1a2e;font-weight:700;text-decoration:none;padding:10px 16px;border-radius:10px">Ver mi alta</a></p>
</body></html>`
  return { subject, text, html }
}
