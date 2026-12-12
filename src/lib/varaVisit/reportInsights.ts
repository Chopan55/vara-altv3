/**
 * La visita que decide: convierte el reporte de un Visit Partner en algo que cambia la decisión.
 *
 * El partner registra HECHOS ("mancha de humedad en el techo del baño"). Este módulo cruza cada
 * hecho con la base de conocimiento de VARA (fichas de arquitecto y de riesgo) y devuelve:
 *   - qué significa ese hecho, en palabras simples,
 *   - qué hacer y con quién confirmarlo,
 *   - qué preguntarle al vendedor, para el comprador,
 *   - qué preguntan los interesados, agrupado por tema, para el vendedor.
 *
 * Reglas:
 *  - No inventa: si un hecho no coincide con ninguna ficha, se muestra tal cual, sin interpretación.
 *  - No es un peritaje: todo lo estructural, de gas, eléctrico o legal lo confirma un profesional.
 *  - El texto del reporte lo escribió una persona: se muestra como texto, nunca como instrucción.
 *  - Es puro (sin red ni base): se testea solo y corre en el navegador.
 */

import { findKnowledge, type KnowledgeCountry, type KnowledgeEntry } from '@/data/knowledge'
import type { ReportedIssue, VisitReport, VisitServiceType } from '@/types/varaVisit'

export type FindingSeverity = 'HIGH' | 'MEDIUM' | 'LOW'

export const FINDING_SEVERITY_LABELS: Record<FindingSeverity, string> = {
  HIGH: 'Importante',
  MEDIUM: 'A revisar',
  LOW: 'Para tener en cuenta',
}

export interface VisitFinding {
  /** Id estable: la ficha de conocimiento, o el hecho cuando no hay ficha. */
  id: string
  severity: FindingSeverity
  /** Los hechos del reporte que dispararon este hallazgo, tal como los escribió el partner. */
  evidence: string[]
  title: string
  /** Qué significa, en simple. */
  meaning: string
  /** El párrafo «Qué hacer» de la ficha, si lo tiene. */
  nextStep: string | null
  /** Con quién se confirma (arquitecto, gasista, escribano…). */
  confirmWith: string[]
  knowledgeId: string | null
}

export interface VisitInsights {
  findings: VisitFinding[]
  /** Hechos sin ficha que los explique: se muestran tal cual. */
  otherFacts: string[]
  /** Para el comprador: qué pedirle al vendedor, idealmente por escrito. */
  askSeller: string[]
  counts: Record<FindingSeverity, number>
  /** Una línea para arriba de todo. */
  headline: string
}

/** Fichas cuyo tema puede cambiar la decisión o el precio: arrancan como «A revisar». */
const SERIOUS_TOPICS = [
  'humedad', 'fisuras', 'estructura', 'portantes', 'techos', 'electric', 'gas', 'sanitaria', 'materiales-riesgosos',
]

const SEVERITY_RANK: Record<FindingSeverity, number> = { HIGH: 3, MEDIUM: 2, LOW: 1 }

/** Solo las fichas que hablan de la propiedad y de riesgos; no las del producto ni de decoración. */
function isUsefulKind(e: KnowledgeEntry): boolean {
  return e.kind === 'architect' || e.kind === 'risk'
}

/** Extrae el párrafo «Qué hacer: …» del cuerpo de una ficha. */
export function nextStepOf(e: KnowledgeEntry): string | null {
  const m = e.body.match(/Qu[eé] hacer:\s*([\s\S]+?)(?:\n\n|$)/)
  return m ? m[1].trim() : null
}

function baseSeverity(e: KnowledgeEntry): FindingSeverity {
  return SERIOUS_TOPICS.some(t => e.id.includes(t)) ? 'MEDIUM' : 'LOW'
}

function maxSeverity(a: FindingSeverity, b: FindingSeverity): FindingSeverity {
  return SEVERITY_RANK[a] >= SEVERITY_RANK[b] ? a : b
}

function clean(s: string): string {
  return s.replace(/\s+/g, ' ').trim()
}

interface Fact {
  text: string
  severity: FindingSeverity | null
}

/** Los hechos del reporte que hablan de la propiedad (no de coordinación ni de acceso). */
function factsOf(report: VisitReport): Fact[] {
  const facts: Fact[] = report.observations.map(o => ({ text: clean(o), severity: null }))
  for (const i of report.issues) {
    if (i.category === 'SCHEDULING' || i.category === 'ACCESS') continue
    facts.push({ text: clean(i.description), severity: issueSeverity(i) })
  }
  return facts.filter(f => f.text.length > 0)
}

function issueSeverity(i: ReportedIssue): FindingSeverity {
  if (i.category === 'SAFETY') return 'HIGH'
  return i.severity
}

/** Pregunta concreta para el vendedor a partir de un hallazgo. */
function questionFor(f: VisitFinding): string {
  const fact = f.evidence[0]
  return `En la visita se vio: «${fact}». ¿Cuál es la causa y qué se hizo? Pedilo por escrito.`
}

export function buildVisitInsights(
  report: VisitReport,
  opts: { serviceType: VisitServiceType; country?: KnowledgeCountry },
): VisitInsights {
  const country = opts.country ?? 'AR'
  const audience = opts.serviceType === 'SHOW_PROPERTY' ? 'SELL' : 'BUY'
  const byId = new Map<string, VisitFinding>()
  const otherFacts: string[] = []

  for (const fact of factsOf(report)) {
    const match = findKnowledge(fact.text, undefined, 4, country).find(isUsefulKind)
    if (!match) {
      if (fact.severity) {
        // Un problema que el partner marcó, aunque no tengamos ficha: igual es un hallazgo.
        const id = `hecho:${fact.text.toLowerCase()}`
        byId.set(id, {
          id, severity: fact.severity, evidence: [fact.text], title: fact.text,
          meaning: 'El Visit Partner lo marcó como un problema. No tenemos una ficha que lo explique: preguntalo directamente.',
          nextStep: null, confirmWith: [], knowledgeId: null,
        })
      } else {
        otherFacts.push(fact.text)
      }
      continue
    }
    const sev = fact.severity ? maxSeverity(fact.severity, baseSeverity(match)) : baseSeverity(match)
    const prev = byId.get(match.id)
    if (prev) {
      if (!prev.evidence.includes(fact.text)) prev.evidence.push(fact.text)
      prev.severity = maxSeverity(prev.severity, sev)
      continue
    }
    byId.set(match.id, {
      id: match.id,
      severity: sev,
      evidence: [fact.text],
      title: match.title,
      meaning: match.summary,
      nextStep: nextStepOf(match),
      confirmWith: match.confirmWith ?? [],
      knowledgeId: match.id,
    })
  }

  const findings = [...byId.values()].sort((a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity])
  const counts: Record<FindingSeverity, number> = { HIGH: 0, MEDIUM: 0, LOW: 0 }
  for (const f of findings) counts[f.severity] += 1

  const askSeller = audience === 'BUY'
    ? findings.filter(f => f.severity !== 'LOW').map(questionFor)
    : []

  return { findings, otherFacts, askSeller, counts, headline: headlineFor(findings.length, counts, audience) }
}

function headlineFor(total: number, c: Record<FindingSeverity, number>, audience: 'BUY' | 'SELL'): string {
  if (total === 0) {
    return audience === 'BUY'
      ? 'La visita no dejó hallazgos sobre el estado de la casa.'
      : 'La visita no dejó hallazgos sobre el estado de tu propiedad.'
  }
  const parts: string[] = []
  if (c.HIGH) parts.push(`${c.HIGH} importante${c.HIGH > 1 ? 's' : ''}`)
  if (c.MEDIUM) parts.push(`${c.MEDIUM} a revisar`)
  if (c.LOW) parts.push(`${c.LOW} para tener en cuenta`)
  return `La visita dejó ${total} hallazgo${total > 1 ? 's' : ''}: ${parts.join(', ')}.`
}

// ─────────────────────── Vendedor: lo que preguntan los interesados ───────────────────────

export interface QuestionTopic {
  id: string
  label: string
  /** Sugerencia para el aviso o para la próxima visita. */
  tip: string
  /** Preguntas textuales que cayeron en este tema. */
  questions: string[]
  /** En cuántas visitas distintas apareció. */
  visits: number
}

const TOPICS: { id: string; label: string; tip: string; words: string[] }[] = [
  { id: 'expensas', label: 'Expensas y gastos', tip: 'Poné el monto de expensas del último mes en el aviso y tené a mano la última liquidación.', words: ['expensa', 'abl', 'impuesto', 'servicio', 'gasto', 'luz', 'agua', 'gas natural', 'arba'] },
  { id: 'precio', label: 'Precio y forma de pago', tip: 'Definí antes qué margen de negociación aceptás y si aceptás crédito. VARA no negocia por vos.', words: ['precio', 'negociable', 'rebaja', 'descuento', 'contado', 'credito', 'hipotec', 'financ', 'permuta', 'dolar'] },
  { id: 'papeles', label: 'Papeles y escritura', tip: 'Tené escritura, planos aprobados y estado de deudas listos. Lo confirma tu escribano.', words: ['escritura', 'plano', 'titulo', 'sucesion', 'herencia', 'apto credito', 'deuda', 'hipoteca', 'reglamento'] },
  { id: 'estado', label: 'Estado y arreglos', tip: 'Si hay algo para arreglar, decilo en el aviso con lo que se hizo y cuándo. Evita sorpresas en la visita.', words: ['humedad', 'arreglo', 'reforma', 'filtra', 'techo', 'caneria', 'instalacion', 'electric', 'pintura', 'antiguedad', 'anos tiene'] },
  { id: 'plazos', label: 'Plazos y entrega', tip: 'Aclará en el aviso cuándo se puede entregar y si sale ocupada o libre.', words: ['entrega', 'mudanza', 'plazo', 'ocupad', 'inquilino', 'disponible', 'reserva', 'sena'] },
  { id: 'entorno', label: 'Barrio y entorno', tip: 'Sumá al aviso transporte, escuelas y comercios cerca. Es lo que preguntan.', words: ['barrio', 'seguridad', 'colegio', 'escuela', 'transporte', 'colectivo', 'tren', 'subte', 'ruido', 'vecino', 'comercio'] },
  { id: 'edificio', label: 'Edificio y amenities', tip: 'Listá amenities, cochera y baulera con detalle. Si se pagan aparte, decilo.', words: ['cochera', 'baulera', 'ascensor', 'pileta', 'amenities', 'portero', 'seguridad 24', 'mascota', 'parrilla', 'terraza'] },
]

function normText(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

/** Agrupa las preguntas de los interesados de una o varias visitas a la misma propiedad. */
export function groupBuyerQuestions(reports: VisitReport[]): { topics: QuestionTopic[]; other: string[] } {
  const topics = new Map<string, QuestionTopic>()
  const visitsPerTopic = new Map<string, Set<string>>()
  const other: string[] = []

  for (const r of reports) {
    for (const raw of r.questionsAsked) {
      const q = clean(raw)
      if (!q) continue
      const n = normText(q)
      const t = TOPICS.find(t => t.words.some(w => n.includes(w)))
      if (!t) { other.push(q); continue }
      const topic = topics.get(t.id) ?? { id: t.id, label: t.label, tip: t.tip, questions: [], visits: 0 }
      topic.questions.push(q)
      topics.set(t.id, topic)
      const seen = visitsPerTopic.get(t.id) ?? new Set<string>()
      seen.add(r.bookingId)
      visitsPerTopic.set(t.id, seen)
    }
  }
  for (const [id, t] of topics) t.visits = visitsPerTopic.get(id)?.size ?? 0
  const sorted = [...topics.values()].sort((a, b) => b.visits - a.visits || b.questions.length - a.questions.length)
  return { topics: sorted, other }
}
