/**
 * Tipos de la base. Espejo de supabase/migrations/20260919000000_initial_schema.sql
 *
 * Con el proyecto ya creado se pueden regenerar con:
 *   npx supabase gen types typescript --project-id <id> > src/lib/supabase/types.ts
 */

import type * as V from './visitRows'

export type OperationTypeDb = 'BUY_PROPERTY' | 'SELL_PROPERTY' | 'LAND_PURCHASE' | 'COMMERCIAL_PROPERTY'
export type OperationStatusDb = 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'DRAFT'
export type TaskStatusDb = 'TODO' | 'IN_PROGRESS' | 'BLOCKED' | 'DONE' | 'NOT_APPLICABLE'
export type TaskPriorityDb = 'HIGH' | 'MEDIUM' | 'LOW'
export type DocumentStatusDb = 'PENDING' | 'RECEIVED' | 'IN_REVIEW' | 'APPROVED' | 'REJECTED' | 'EXPIRED'
export type DocumentCategoryDb =
  | 'ESCRITURA' | 'PLANOS' | 'INFORMES' | 'IMPUESTOS' | 'EXPENSAS' | 'SERVICIOS'
  | 'CERTIFICADOS' | 'CONTRATOS' | 'RESERVA' | 'TASACIONES' | 'OTROS'
export type PropertyTypeDb = 'HOUSE' | 'APARTMENT' | 'PH' | 'LAND' | 'GARAGE' | 'LOCAL' | 'OFFICE' | 'FIELD' | 'DEVELOPMENT_UNIT' | 'INDUSTRIAL' | 'OTHER'
export type CurrencyDb = 'USD' | 'ARS' | 'MXN' | 'CLP' | 'COP' | 'BRL' | 'PEN' | 'UYU' | 'PYG'
// ISO 3166-1 alpha-2
export type CountryCodeDb = 'AR' | 'MX' | 'CL' | 'CO' | 'PE' | 'BR' | 'UY' | 'PY'
export type RiskSeverityDb = 'HIGH' | 'MEDIUM' | 'LOW'
export type RiskCategoryDb = 'DOCUMENTAL' | 'DOMINIAL' | 'FISCAL' | 'LEGAL' | 'FINANCIERO' | 'OPERATIVO'
export type PropertySourceDb = 'IMPORTED' | 'MANUAL'
export type VisitStatusDb = 'PENDIENTE' | 'CONFIRMADA' | 'RECHAZADA' | 'REALIZADA'
export type PublishStatusDb = 'SOLICITADO' | 'EN_PROCESO' | 'PUBLICADO' | 'RECHAZADO'
export type RelationTypeDb =
  | 'SALE_FUNDS_PURCHASE' | 'SALE_MUST_CLOSE_BEFORE_PURCHASE'
  | 'PURCHASE_DEPENDS_ON_SALE' | 'SAME_MOVE' | 'USER_LINKED'

export type ProfileRow = {
  id: string
  full_name: string | null
  /** Agregada por 20260921000000_vara_visit.sql. Default 'CLIENT'. */
  role: V.UserRoleDb
  province: string | null
  country: CountryCodeDb | null
  phone: string | null
  onboarded: boolean
  created_at: string
  updated_at: string
}

export type CandidateStatusDb =
  | 'ANALYZING' | 'FAVORITE' | 'VISITED' | 'DISCARDED' | 'PROMOTED'

export type PropertyRow = {
  id: string
  user_id: string
  source: PropertySourceDb
  source_url: string | null
  portal: string | null
  title: string
  type: PropertyTypeDb
  price: number | null
  currency: CurrencyDb
  address: string | null
  neighborhood: string | null
  city: string | null
  province: string | null
  country: CountryCodeDb | null
  surface_total: number | null
  surface_covered: number | null
  rooms: number | null
  bedrooms: number | null
  bathrooms: number | null
  garage: boolean
  description: string | null
  features: string[]
  expenses: number | null
  age_years: number | null
  remote_images: string[]
  // Decision Center: una propiedad en evaluacion NO es todavia una operacion.
  candidate_status: CandidateStatusDb
  promoted_operation_id: string | null
  promoted_at: string | null
  user_notes: string | null
  discard_reason: string | null
  created_at: string
  updated_at: string
}

export type PropertyPhotoRow = {
  id: string
  user_id: string
  property_id: string | null
  storage_path: string
  label: string
  is_cover: boolean
  position: number
  created_at: string
}

export type OperationRow = {
  id: string
  user_id: string
  property_id: string | null
  type: OperationTypeDb
  status: OperationStatusDb
  title: string
  subtitle: string | null
  province: string
  province_code: string
  country: CountryCodeDb | null
  locale: string | null
  city: string | null
  current_stage_key: string | null
  stages_state: Record<string, unknown>
  created_at: string
  updated_at: string
}

export type OperationTaskRow = {
  id: string
  user_id: string
  operation_id: string
  stage_key: string
  task_key: string
  title: string
  description: string | null
  why: string | null
  status: TaskStatusDb
  priority: TaskPriorityDb
  notes: string | null
  due_date: string | null
  completed_at: string | null
  created_at: string
  updated_at: string
}

export type ParticipantRoleDb =
  | 'NOTARY' | 'BROKER' | 'ACCOUNTANT' | 'LAWYER'
  | 'APPRAISER' | 'COUNTERPARTY' | 'BANK' | 'OTHER'

/** Datos de contacto de terceros. Solo los ve quien los carga. */
export type OperationParticipantRow = {
  id: string
  user_id: string
  operation_id: string
  name: string
  role: ParticipantRoleDb
  email: string | null
  phone: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

/** Invitación a una operación. Solo el dueño las ve; el invitado ve la suya una vez aceptada. */
export type OperationMemberRow = {
  id: string
  operation_id: string
  owner_id: string
  invited_email: string
  role: ParticipantRoleDb
  invite_token: string
  member_user_id: string | null
  accepted_at: string | null
  revoked_at: string | null
  created_at: string
}

export type AcceptInviteResult =
  | { ok: true; operationId: string }
  | { ok: false; reason: 'NOT_SIGNED_IN' | 'INVALID' | 'OWNER' | 'USED' | 'EMAIL_MISMATCH'; invitedEmail?: string }

/** Lo que ve un miembro: campos seguros, sin notas ni rutas de archivo. */
export type SharedOperationView = {
  role: ParticipantRoleDb
  operation: {
    id: string; type: string; status: string; title: string; province: string; city: string | null
    currentStageKey: string | null; updatedAt: string; ownerName: string | null
  }
  documents: { name: string; category: string; status: string; updatedAt: string }[]
}

export type SharedOperationSummary = {
  operationId: string; title: string; type: string; role: ParticipantRoleDb; acceptedAt: string
}

/** Verificación de identidad manual. El veredicto lo pone un admin (trigger en la base). */
export type IdentityVerificationRow = {
  user_id: string
  status: 'SUBMITTED' | 'VERIFIED' | 'REJECTED'
  document_path: string
  selfie_path: string
  submitted_at: string
  reviewed_at: string | null
  reviewed_by: string | null
  rejection_reason: string | null
  updated_at: string
}

export type ApiOperation = {
  id: string; title: string; type: string; status: string; province_code: string; created_at: string; updated_at: string
}

/** Clave de API: se guarda el SHA-256, nunca la clave. */
export type ApiKeyRow = {
  id: string; user_id: string; name: string; prefix: string; key_hash: string
  created_at: string; last_used_at: string | null; revoked_at: string | null
}

export type WebhookEndpointRow = {
  id: string; user_id: string; url: string; secret: string; events: string[]
  created_at: string; revoked_at: string | null
}

/** Señales de confianza de un participante: solo booleanos y conteos. */
export type OperationTrustEntry = {
  userId: string; isOwner: boolean; role: string; name: string | null
  emailVerified: boolean; hasPhone: boolean; identityVerified: boolean; operationsCount: number
}

export type ActivityKindDb =
  | 'OPERATION_CREATED' | 'DOCUMENT_REQUESTED' | 'DOCUMENT_UPLOADED'
  | 'DOCUMENT_STATUS_CHANGED' | 'DOCUMENT_REMOVED' | 'OFFER_CREATED'
  | 'OFFER_SENT' | 'OFFER_STATUS_CHANGED' | 'PROPERTY_PROMOTED' | 'NOTE_ADDED'

/** Append-only: solo se lee. Los triggers de la base son quienes escriben. */
export type ActivityEventRow = {
  id: string
  user_id: string
  operation_id: string
  kind: ActivityKindDb
  summary: string
  detail: string | null
  metadata: Record<string, unknown>
  created_at: string
}

export type OfferStatusDb =
  | 'DRAFT' | 'SENT' | 'COUNTERED' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN' | 'EXPIRED'

export type OfferPartyDb = 'BUYER' | 'SELLER'

/** Una oferta. `amount` llega como number desde numeric(14,2). */
export type OfferRow = {
  id: string
  user_id: string
  operation_id: string
  property_id: string | null
  parent_offer_id: string | null
  party: OfferPartyDb
  status: OfferStatusDb
  amount: number
  currency: string
  conditions: string[]
  valid_until: string | null
  message: string | null
  response_note: string | null
  responded_at: string | null
  created_at: string
  updated_at: string
}

export type OperationDocumentRow = {
  id: string
  user_id: string
  operation_id: string
  task_id: string | null
  name: string
  category: DocumentCategoryDb
  status: DocumentStatusDb
  storage_path: string | null
  version: number
  notes: string | null
  document_date: string | null
  created_at: string
  updated_at: string
}

export type OperationRiskRow = {
  id: string
  user_id: string
  operation_id: string
  severity: RiskSeverityDb
  category: RiskCategoryDb
  label: string
  detail: string | null
  evidence: string | null
  recommendation: string | null
  resolved: boolean
  created_at: string
}

export type OperationRelationRow = {
  id: string
  user_id: string
  from_operation_id: string
  to_operation_id: string
  type: RelationTypeDb
  metadata: Record<string, unknown>
  created_at: string
}

export type VisitRequestRow = {
  id: string
  user_id: string
  property_id: string | null
  buyer_name: string
  buyer_phone: string | null
  buyer_email: string | null
  visit_date: string
  visit_time: string | null
  message: string | null
  status: VisitStatusDb
  agent: string | null
  created_at: string
  updated_at: string
}

export type PublishRequestRow = {
  id: string
  user_id: string
  property_id: string
  portal: string
  status: PublishStatusDb
  listing_url: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

/**
 * Al insertar solo son obligatorias las columnas NOT NULL sin default.
 * El resto las completa Postgres.
 */
type Insert<T, Req extends keyof T> = Pick<T, Req> & Partial<Omit<T, Req>>

type ContactRequestRow = { id: string; name: string; email: string; message: string; created_at: string }

export type DocumentAiSummaryRow = {
  id: string
  user_id: string
  document_id: string
  summary: Record<string, unknown>
  created_at: string
  updated_at: string
}

export type WorkflowRuleOverrideRow = {
  id: string
  user_id: string
  rule_id: string
  enabled: boolean
  updated_at: string
}

/** Supabase exige Row/Insert/Update/Relationships en cada tabla. Sin Relationships infiere `never`. */
/** Negociación del usuario (migración 20260928000000_negotiations). */
export type NegotiationRow = {
  id: string
  user_id: string
  operation_id: string | null
  title: string
  counterparty_role: string | null
  counterparty_style: string | null
  objetivo: string | null
  target: string | null
  walk_away: string | null
  batna: string | null
  deadline: string | null
  current_offer: string | null
  negotiation_history: string | null
  other_context: string | null
  next_action: string | null
  status: 'active' | 'closed' | 'paused'
  created_at: string
  updated_at: string
}

/** Un análisis guardado de una negociación. `result` es la respuesta de /api/negotiation. */
export type NegotiationMessageRow = {
  id: string
  negotiation_id: string
  user_id: string
  mode: string
  channel: string | null
  input_message: string | null
  result: unknown
  created_at: string
}

/** Totales de `funnel_summary` (producción, últimos N días). */
export type FunnelSummary = {
  days: number
  visitors: number
  analyzed: number
  operations: number
  invited: number
  shares: number
  shared_views: number
  from_share: number
  cohort_7d: number
  returned_7d: number
  /** Desde la migración 20261129000001; si la base todavía no la tiene, no vienen. */
  plan_viewers?: number
  plan_choosers?: number
  /** Desde la migración 20270102000000. Personas que empezaron un análisis propio. */
  started?: number
  /** Empezaron y no terminaron ninguno en el período. */
  stuck?: number
  /** De las trabadas, a cuántas VARA no les pudo leer o analizar el aviso. */
  stuck_failed?: number
  /** Portales donde falló la lectura, con personas (de más a menos, hasta 5). */
  failed_portals?: { portal: string; people: number }[]
}

/** Avisos que la persona suma para comparar; la tabla se crea con supabase/migrations/20261129000000_user_comparables.sql. */
export type UserComparableRow = {
  id: string
  user_id: string
  listing_id: string
  listing: unknown
  created_at: string
}

/** «Cómo entrar» de una visita, aparte de la reserva; la tabla se crea con supabase/migrations/20261202000001_visit_bloqueantes.sql. */
export type VisitBookingAccessRow = {
  booking_id: string
  access_instructions: string
  updated_at: string
}

/** Avance del recorrido guiado, una fila por persona; la tabla se crea con supabase/migrations/20261202000000_user_guided_journey.sql. */
export type UserGuidedJourneyRow = {
  user_id: string
  state: unknown
  updated_at: string
}

/** Resumen diario por email (opt-in). El usuario solo escribe `email_digest`. */
export type AlertPreferencesRow = {
  user_id: string
  email_digest: boolean
  unsubscribe_token: string
  last_sent_at: string | null
  last_digest_key: string | null
  created_at: string
  updated_at: string
}

/** «Mi situación»: lo que la persona cuenta de su operación (todo opcional). Solo la ve su dueña. */
export type OperationClientContextRow = {
  operation_id: string
  user_id: string
  motivo: string | null
  dolor: string | null
  objetivo: string | null
  familia: string | null
  urgencia: string | null
  gustos: string[]
  notas: string | null
  created_at: string
  updated_at: string
}

type Tbl<R, Req extends keyof R> = {
  Row: R
  Insert: Insert<R, Req>
  Update: Partial<R>
  Relationships: []
}

export type Database = {
  public: {
    // Supabase exige estas cuatro claves aunque estén vacías: sin ellas
    // el cliente no infiere los tipos de insert/update.
    Views: Record<never, never>
    /** Funciones RPC declaradas en las migraciones. Sin esto, `.rpc()` infiere `never`. */
    Functions: {
      next_visit_code_seq: { Args: Record<string, never>; Returns: number }
      /** Baja del resumen por email con el token del link, sin sesión. */
      alerts_unsubscribe: { Args: { p_token: string }; Returns: boolean }
      /** Embudo de producto: registra un paso con un id anónimo de navegador. */
      track_event: {
        Args: { p_anon: string; p_name: string; p_env?: string; p_path?: string | null; p_props?: Record<string, string | number | boolean | null> }
        Returns: undefined
      }
      /** Totales del embudo en producción. Solo ADMIN. */
      funnel_summary: { Args: { p_days?: number }; Returns: FunnelSummary }
      /** Solo el cliente dueño de la visita. El PIN ya no se puede leer con un select. */
      get_booking_pin: { Args: { p_booking_id: string }; Returns: string | null }
      /** Público: pedidos de cobertura por zona (solo totales, zonas con 3+). Migración 20261213000000. */
      mark_partner_notices_read: { Args: Record<string, never>; Returns: undefined }
      visit_coverage_demand: { Args: { p_limit?: number }; Returns: { zone_label: string; requests: number }[] }
      /** Solo el partner asignado. El contador de intentos vive en la base. */
      verify_visit_pin: {
        Args: { p_booking_id: string; p_pin: string }
        Returns: { ok: boolean; reason?: string; attemptsLeft?: number }
      }
      admin_reset_pin: { Args: { p_booking_id: string }; Returns: undefined }
      admin_contact_requests: {
        Args: { p_limit?: number }
        Returns: { id: string; name: string; email: string; message: string; created_at: string }[]
      }
      /** Examen del Visit Partner: lo corrige la base (clave, intentos y estado viven allá). */
      partner_submit_quiz: {
        Args: { p_partner_id: string; p_answers: Record<string, number> }
        Returns:
          | { ok: true; score: number; correct: number; total: number; passed: boolean; wrong: string[]; attemptsLeft: number }
          | { ok: false; reason: 'NO_TRAINING' | 'ALREADY_PASSED' | 'EXPIRED' | 'NO_ATTEMPTS' | 'MODULES_PENDING' }
      }
      admin_approve_partner: {
        Args: { p_partner_id: string }
        Returns: { ok: boolean; missing?: string[] }
      }
      reject_assignment: { Args: { p_booking_id: string; p_reason?: string }; Returns: undefined }
      accept_operation_invite: { Args: { p_token: string }; Returns: AcceptInviteResult }
      get_shared_operation: { Args: { p_operation_id: string }; Returns: SharedOperationView | null }
      list_shared_operations: { Args: Record<string, never>; Returns: SharedOperationSummary[] }
      get_operation_trust: { Args: { p_operation_id: string }; Returns: OperationTrustEntry[] | null }
      /** API pública con clave: null si la clave no existe o está revocada. */
      api_list_operations: { Args: { p_key_hash: string }; Returns: ApiOperation[] | null }
      api_get_operation: { Args: { p_key_hash: string; p_operation_id: string }; Returns: ApiOperation | { error: 'unauthenticated' } | null }
    }
    Enums: Record<never, never>
    CompositeTypes: Record<never, never>
    Tables: {
      profiles: Tbl<ProfileRow, 'id'>
      properties: Tbl<PropertyRow, 'user_id'>
      property_photos: Tbl<PropertyPhotoRow, 'user_id' | 'storage_path'>
      operations: Tbl<OperationRow, 'user_id' | 'type'>
      operation_tasks: Tbl<OperationTaskRow, 'user_id' | 'operation_id' | 'stage_key' | 'task_key' | 'title'>
      operation_documents: Tbl<OperationDocumentRow, 'user_id' | 'operation_id' | 'name'>
      offers: Tbl<OfferRow, 'user_id' | 'operation_id' | 'amount'>
      activity_events: Tbl<ActivityEventRow, 'user_id' | 'operation_id' | 'kind' | 'summary'>
      operation_participants: Tbl<OperationParticipantRow, 'user_id' | 'operation_id' | 'name'>
      operation_members: Tbl<OperationMemberRow, 'operation_id' | 'owner_id' | 'invited_email'>
      identity_verifications: Tbl<IdentityVerificationRow, 'user_id' | 'document_path' | 'selfie_path'>
      api_keys: Tbl<ApiKeyRow, 'user_id' | 'name' | 'prefix' | 'key_hash'>
      webhook_endpoints: Tbl<WebhookEndpointRow, 'user_id' | 'url' | 'secret'>
      alert_preferences: Tbl<AlertPreferencesRow, 'user_id'>
      operation_client_context: Tbl<OperationClientContextRow, 'operation_id' | 'user_id'>
      user_comparables: Tbl<UserComparableRow, 'listing_id' | 'listing'>
      user_guided_journey: Tbl<UserGuidedJourneyRow, 'state'>
      visit_booking_access: Tbl<VisitBookingAccessRow, 'booking_id' | 'access_instructions'>
      operation_risks: Tbl<OperationRiskRow, 'user_id' | 'operation_id' | 'severity' | 'category' | 'label'>
      operation_relations: Tbl<OperationRelationRow, 'user_id' | 'from_operation_id' | 'to_operation_id' | 'type'>
      visit_requests: Tbl<VisitRequestRow, 'user_id' | 'buyer_name' | 'visit_date'>
      publish_requests: Tbl<PublishRequestRow, 'user_id' | 'property_id' | 'portal'>
      negotiations: Tbl<NegotiationRow, 'user_id'>
      negotiation_messages: Tbl<NegotiationMessageRow, 'negotiation_id' | 'user_id' | 'mode'>

      // ── VARA Visit ── (filas en ./visitRows.ts)
      visit_partners: Tbl<V.VisitPartnerRow, 'user_id' | 'display_name' | 'initials'>
      partner_contacts: Tbl<V.PartnerContactRow, 'partner_id' | 'user_id'>
      partner_verifications: Tbl<V.PartnerVerificationRow, 'partner_id' | 'user_id'>
      partner_references: Tbl<V.PartnerReferenceRow, 'partner_id' | 'user_id' | 'name' | 'relationship'>
      partner_training: Tbl<V.PartnerTrainingRow, 'partner_id' | 'user_id'>
      partner_onboarding_notices: Tbl<V.PartnerOnboardingNoticeRow, 'partner_id' | 'user_id' | 'kind' | 'title' | 'body'>
      visit_bookings: Tbl<V.VisitBookingRow,
        'visit_code' | 'requester_user_id' | 'service_type'
        | 'requested_date' | 'requested_time' | 'location_label'>
      visit_assignments: Tbl<V.VisitAssignmentRow, 'booking_id' | 'partner_id'>
      visit_sessions: Tbl<V.VisitSessionRow, 'booking_id' | 'partner_id'>
      visit_reports: Tbl<V.VisitReportRow, 'booking_id' | 'partner_id'>
      partner_reviews: Tbl<V.PartnerReviewRow,
        'booking_id' | 'reviewer_user_id' | 'partner_id' | 'punctuality'
        | 'professionalism' | 'communication' | 'knowledge' | 'report_quality' | 'overall_rating'>
      client_reviews: Tbl<V.ClientReviewRow,
        'booking_id' | 'partner_id' | 'client_user_id'
        | 'punctuality' | 'respect' | 'communication'>
      safety_incidents: Tbl<V.SafetyIncidentRow, 'reported_by_user_id' | 'category' | 'description'>
      coverage_requests: Tbl<V.CoverageRequestRow, 'user_id' | 'zone_label'>
      visit_events: Tbl<V.VisitEventRow, 'name'>
      contact_requests: Tbl<ContactRequestRow, 'name' | 'email' | 'message'>
      document_ai_summaries: Tbl<DocumentAiSummaryRow, 'user_id' | 'document_id' | 'summary'>
      workflow_rule_overrides: Tbl<WorkflowRuleOverrideRow, 'user_id' | 'rule_id' | 'enabled'>
    }
  }
}
