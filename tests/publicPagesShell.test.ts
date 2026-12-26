import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/** Las páginas públicas que traen su propio encabezado van en NO_SHELL: si no, al cargar aparece un segundo encabezado. */
const shell = readFileSync('src/components/layout/AppShell.tsx', 'utf8')
const noShell = shell.match(/const NO_SHELL = new Set\(\[([^\]]*)\]\)/)?.[1] ?? ''

describe('páginas públicas con encabezado propio', () => {
  it('el encabezado público compartido es un <header>', () => {
    expect(readFileSync('src/components/layout/PublicHeader.tsx', 'utf8')).toContain('<header')
  })
  it.each(['/preguntas-frecuentes', '/guias'])('%s no recibe el marco público', path => {
    expect(readFileSync(`src/app${path}/page.tsx`, 'utf8')).toContain('<PublicHeader')
    expect(noShell).toContain(`'${path}'`)
  })
  it.each(['/ar', '/mx'])('%s (portada por país) no recibe el marco público', path => {
    expect(readFileSync('src/components/seo/CountryLanding.tsx', 'utf8')).toContain('<PublicHeader')
    expect(noShell).toContain(`'${path}'`)
  })

  it('las guías (/guias/…) tampoco', () => {
    expect(readFileSync('src/app/guias/[guia]/page.tsx', 'utf8')).toContain('<PublicHeader')
    expect(shell).toContain("pathname.startsWith('/guias/')")
  })
})
