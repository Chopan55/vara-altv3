import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DOCS_ESCRIBANO_RULES, VOICE_DOCS_ESCRIBANO_RULES } from '@/lib/ai/docsEscribano'
import { VOICE_INSTRUCTIONS, VOICE_INSTRUCTIONS_MX, VOICE_INSTRUCTIONS_UNKNOWN } from '@/lib/assistant/realtimeSession'

const VOSEO = /\b(querés|respondés|ofrecé|volvé|seguí|podés|tenés|decí|pedí|mirá|contá|pegá|revisá|confirmá|usá|ayudá|decile|mandale|consultá|hablá|terminá)\b/i

describe('documentos y escribano: ayuda previa, decisión del profesional', () => {
  it('dice que el escribano tiene la última palabra y que VARA ayuda antes', () => {
    expect(DOCS_ESCRIBANO_RULES).toMatch(/última palabra/)
    expect(DOCS_ESCRIBANO_RULES).toMatch(/primera mirada orientativa/)
    expect(DOCS_ESCRIBANO_RULES).toMatch(/alertas/)
    expect(DOCS_ESCRIBANO_RULES).toMatch(/preguntas para hacerle/)
    expect(DOCS_ESCRIBANO_RULES).toMatch(/pasos a seguir/)
  })

  it('no promete validez ni dice que algo está en regla', () => {
    expect(DOCS_ESCRIBANO_RULES).toMatch(/Nunca decir que algo «está en regla»/)
    expect(VOICE_DOCS_ESCRIBANO_RULES).toMatch(/Nunca decir que algo está en regla/)
  })

  it('es transparente: no afirma haber leído un archivo que no recibió', () => {
    expect(DOCS_ESCRIBANO_RULES).toMatch(/el chat no recibe ni lee los archivos subidos/)
    expect(VOICE_DOCS_ESCRIBANO_RULES).toMatch(/no se reciben archivos por la voz/)
  })

  it('no confunde metadatos de VARA con el contenido del documento', () => {
    expect(DOCS_ESCRIBANO_RULES).toMatch(/datos de registro, no el contenido/)
    expect(DOCS_ESCRIBANO_RULES).toMatch(/no afirmar haber leído, revisado o validado el archivo original/)
    expect(VOICE_DOCS_ESCRIBANO_RULES).toMatch(/datos de registro, no su contenido/)
  })

  it('en México usa terminología mexicana y nunca la argentina', () => {
    expect(DOCS_ESCRIBANO_RULES).toMatch(/En México:.*certificado de libertad de gravamen.*nunca boleto, escribano/)
  })

  it('cuida datos sensibles y cubre México (notario) sin voseo', () => {
    expect(DOCS_ESCRIBANO_RULES).toMatch(/notario en México/)
    expect(DOCS_ESCRIBANO_RULES).toMatch(/números de documento, de cuenta ni claves/)
    expect(DOCS_ESCRIBANO_RULES).not.toMatch(VOSEO)
    expect(VOICE_DOCS_ESCRIBANO_RULES).not.toMatch(VOSEO)
  })

  it('está conectado al chat y a la voz de Argentina, México y país desconocido', () => {
    const src = readFileSync(join(__dirname, '../src/app/api/chat/route.ts'), 'utf8')
    expect(src).toMatch(/SCOPE_RULES, '', DOCS_ESCRIBANO_RULES[,\]]/)
    for (const v of [VOICE_INSTRUCTIONS, VOICE_INSTRUCTIONS_MX, VOICE_INSTRUCTIONS_UNKNOWN]) {
      expect(v).toContain(VOICE_DOCS_ESCRIBANO_RULES)
    }
  })
})
