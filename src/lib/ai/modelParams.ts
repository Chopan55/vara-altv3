/**
 * Modelo de reemplazo para todo lo que estaba en gpt-4o / gpt-4o-mini (OpenAI los da de baja el 14-01-2027;
 * el reemplazo oficial es gpt-6-luna). Los modelos de las familias 5 en adelante no aceptan `max_tokens`
 * ni `temperature`: usan `max_completion_tokens` y `reasoning_effort`.
 */
export const REPLACEMENT_MODEL = 'gpt-6-luna'

/** Foto: edición y generación (gpt-image-1 y dall-e-3 ya no existen; los gpt-image-2.5 no aceptan `input_fidelity`). */
export const IMAGE_EDIT_MODEL = 'gpt-image-2.5-flare'
export const IMAGE_GENERATE_MODEL = 'gpt-image-2.5-sunburst'

/** ¿Es un modelo de la familia nueva (gpt-5, gpt-6, …)? */
export const isNewFamily = (model: string): boolean => /^gpt-[5-9]/.test(model)

/** Parámetros de tamaño y estilo de respuesta según la familia del modelo. */
export function completionParams(
  model: string, maxTokens: number, opts: { temperature?: number; effort?: 'none' | 'low' } = {},
): Record<string, unknown> {
  return isNewFamily(model)
    ? { max_completion_tokens: maxTokens, reasoning_effort: opts.effort ?? 'none' }
    : { max_tokens: maxTokens, ...(opts.temperature === undefined ? {} : { temperature: opts.temperature }) }
}
