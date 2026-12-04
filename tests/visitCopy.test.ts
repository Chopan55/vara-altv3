import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8')

describe('VARA Visit: texto antes de confirmar', () => {
  const page = read('src/app/vara-visit/solicitar/page.tsx')
  it('dice que es un servicio pago y que ver cómo funciona no lo contrata', () => {
    expect(page).toContain('servicio pago e independiente')
    expect(page).toContain('Ver cómo funciona no lo contrata')
  })
  it('aclara que el reporte no garantiza nada y que el escribano decide', () => {
    expect(page).toMatch(/no garantiza el estado, la seguridad, el valor ni la documentación/)
    expect(page).toMatch(/escribano decide sobre los documentos y la escritura/)
  })
  it('aclara que el partner no es corredor, no negocia y que no se le da dinero ni llaves', () => {
    expect(page).toMatch(/no es corredor ni representa a ninguna de las partes, y no negocia/)
    expect(page).toMatch(/No le entregues llaves, señas ni dinero/)
  })
})

describe('VARA Visit: la capacitación no deja a la persona sin salida', () => {
  const page = read('src/app/partner/onboarding/page.tsx')
  it('sin intentos explica qué pasó y qué hacer, en vez de un botón apagado', () => {
    expect(page).toContain('Usaste todos los intentos del examen')
    expect(page).not.toContain('Sin intentos disponibles — contactá a VARA')
  })
})

describe('VARA Visit: el cliente ve las fotos de su reporte', () => {
  it('el reporte del cliente carga las fotos con enlace firmado', () => {
    const page = read('src/app/mis-visitas/page.tsx')
    expect(page).toContain('<ReportPhotos paths={report.photoPaths} />')
    expect(page).toContain('visitPhotoUrl')
  })
})
