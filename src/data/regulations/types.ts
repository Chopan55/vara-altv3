import type { OperationType, Currency } from '@/types'

// ── Argentina (24 provincias) ──────────────────────────────────────────────
export type ARProvinceCode =
  | 'CABA' | 'BUENOS_AIRES' | 'CORDOBA' | 'SANTA_FE' | 'MENDOZA'
  | 'TUCUMAN' | 'ENTRE_RIOS' | 'SALTA' | 'MISIONES' | 'CHACO'
  | 'CORRIENTES' | 'SANTIAGO_DEL_ESTERO' | 'SAN_JUAN' | 'JUJUY'
  | 'RIO_NEGRO' | 'NEUQUEN' | 'FORMOSA' | 'CHUBUT' | 'SAN_LUIS'
  | 'CATAMARCA' | 'LA_RIOJA' | 'LA_PAMPA' | 'SANTA_CRUZ' | 'TIERRA_DEL_FUEGO'

// ── México (top 10 mercados inmobiliarios) ─────────────────────────────────
export type MXStateCode =
  | 'CDMX' | 'JALISCO' | 'NUEVO_LEON' | 'ESTADO_DE_MEXICO'
  | 'PUEBLA' | 'GUANAJUATO' | 'CHIHUAHUA' | 'BAJA_CALIFORNIA'
  | 'QUERETARO' | 'YUCATAN'

// Agregar nuevos países: extender con un nuevo type y sumarlo al union
export type ProvinceCode = ARProvinceCode | MXStateCode

export type DataConfidence = 'VERIFIED' | 'PARTIAL' | 'ESTIMATED' | 'UNVERIFIED'

export interface StampTaxRule {
  /** Tasa (o el piso del rango, si hay `totalRateMax`). */
  totalRate: number
  /**
   * Techo del rango cuando la tasa no es una sola: tarifa progresiva, varía por
   * municipio o las fuentes no coinciden. Los costos se muestran como rango.
   */
  totalRateMax?: number
  /** Supuesto prudente de VARA, sin fuente oficial: el comprador puede terminar pagando también la parte del vendedor, y el tope del rango suma las dos. */
  buyerOftenPaysAll?: boolean
  buyerShare: number
  sellerShare: number
  base: 'PRICE_OR_FISCAL' | 'VIR' | 'FISCAL_ONLY' | 'PRICE_ONLY'
  virMultiplier?: number
  exemptions: StampTaxExemption[]
  confidence: DataConfidence
  sourceUrl?: string
  notes?: string
}

export interface StampTaxExemption {
  description: string
  condition: string
  maxFiscalValue?: number
}

export interface RegulatoryEntity {
  name: string
  acronym: string
  url?: string
  phone?: string
  address?: string
  role: 'IMPOSITIVO' | 'REGISTRO' | 'COLEGIO_ESCRIBANOS' | 'MUNICIPAL' | 'NACIONAL'
}

export interface NotaryFeeRule {
  minRate: number
  maxRate: number
  buyerShare: number
  sellerShare: number
  vatApplies: boolean
  /** Arancel publicado; si falta, se cita el sitio del Colegio. */
  sourceUrl?: string
  /** Quién paga el honorario, publicado. Si falta, el reparto es un supuesto de VARA y se avisa en pantalla. */
  shareSourceUrl?: string
  notes?: string
}

export interface RegistryFeeRule {
  rate?: number
  minimum?: number
  notes?: string
}

export interface RequiredDocument {
  id: string
  name: string
  responsibleParty: 'VENDEDOR' | 'COMPRADOR' | 'ESCRIBANO' | 'AMBOS'
  category: 'IDENTIDAD' | 'DOMINIO' | 'IMPOSITIVO' | 'SERVICIOS' | 'REGISTRAL' | 'LEGAL' | 'UIF'
  isUniversal: boolean
  provinceSpecific?: boolean
  notes?: string
}

export interface KeyMunicipality {
  name: string
  extraRequirements: string[]
  hasTransferTax: boolean
  transferTaxRate?: number
}

export interface ProvinceRegulation {
  code: ProvinceCode
  name: string
  displayName: string
  entities: RegulatoryEntity[]
  stampTax: StampTaxRule
  notaryFee: NotaryFeeRule
  registryFee: RegistryFeeRule
  documents: RequiredDocument[]
  keyMunicipalities: KeyMunicipality[]
  particularities: string[]
  lastUpdated: string
  dataConfidence: DataConfidence
}

export interface RegulatoryChecklist {
  province: ProvinceCode
  provinceName: string
  operationType: OperationType
  stages: ChecklistStage[]
  costs: CostBreakdown
  warnings: string[]
  dataConfidence: DataConfidence
  /** Fecha de la última revisión de los datos regulatorios de la jurisdicción (AAAA-MM-DD). */
  lastUpdated?: string
}

export interface ChecklistStage {
  order: number
  name: string
  durationDays: string
  tasks: ChecklistTask[]
}

export interface ChecklistTask {
  id: string
  title: string
  description: string
  responsibleParty: string
  documents: string[]
  estimatedCost?: string
  warnings?: string[]
  isProvinceSpecific?: boolean
}

export interface CostBreakdown {
  currency: Currency
  propertyValue: number
  stampTaxBuyer: CostLine
  stampTaxSeller: CostLine
  notaryFeeBuyer: CostLine
  notaryFeeSeller: CostLine
  registryFee: CostLine
  certificates: CostLine
  totalBuyer: CostRange
  totalSeller: CostRange
  notes: string[]
}

export interface CostLine {
  label: string
  minAmount: number
  maxAmount: number
  currency: Currency
  isEstimate: boolean
  source: string
  notes?: string
}

export interface CostRange {
  min: number
  max: number
  percentMin: number
  percentMax: number
  currency: Currency
}
