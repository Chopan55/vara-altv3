/**
 * Barrios de CABA y localidades del GBA, para reconocer la ubicación cuando el aviso la nombra en el título o en el enlace.
 * Si nombra dos lugares distintos o parece una calle («Av. Belgrano 1200»), no se adivina.
 */
const PLACES = [
  // CABA
  'Agronomía', 'Almagro', 'Balvanera', 'Barracas', 'Belgrano', 'Boedo', 'Caballito', 'Chacarita', 'Coghlan', 'Colegiales', 'Constitución',
  'Flores', 'Floresta', 'La Boca', 'La Paternal', 'Liniers', 'Mataderos', 'Monserrat', 'Montserrat', 'Monte Castro', 'Nueva Pompeya', 'Núñez',
  'Palermo', 'Palermo Chico', 'Palermo Hollywood', 'Palermo Soho', 'Palermo Viejo', 'Las Cañitas', 'Parque Avellaneda', 'Parque Chacabuco',
  'Parque Chas', 'Parque Patricios', 'Puerto Madero', 'Recoleta', 'Barrio Norte', 'Saavedra', 'San Cristóbal', 'San Nicolás', 'San Telmo',
  'Vélez Sarsfield', 'Versalles', 'Villa Crespo', 'Villa del Parque', 'Villa Devoto', 'Villa General Mitre', 'Villa Lugano', 'Villa Luro',
  'Villa Ortúzar', 'Villa Pueyrredón', 'Villa Real', 'Villa Riachuelo', 'Villa Santa Rita', 'Villa Soldati', 'Villa Urquiza',
  // GBA
  'Vicente López', 'Olivos', 'La Lucila', 'Munro', 'Villa Martelli', 'Florida', 'San Isidro', 'Martínez', 'Acassuso', 'Beccar', 'Boulogne',
  'San Fernando', 'Tigre', 'Nordelta', 'General Pacheco', 'Don Torcuato', 'Benavídez', 'Escobar', 'Ingeniero Maschwitz', 'Pilar', 'Del Viso',
  'Villa Rosa', 'Manzanares', 'San Miguel', 'Bella Vista', 'Ituzaingó', 'Castelar', 'Morón', 'Haedo', 'Ramos Mejía', 'San Justo',
  'Avellaneda', 'Lanús', 'Banfield', 'Lomas de Zamora', 'Temperley', 'Adrogué', 'Quilmes', 'Bernal', 'Berazategui', 'Hudson', 'Canning', 'Ezeiza', 'La Plata',
]

const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

const KNOWN = PLACES.map(label => ({ label, key: plain(label) })).sort((a, b) => b.key.length - a.key.length)
const STREET_BEFORE = /\b(?:av|avenida|avda|calle|pje|pasaje|bv|boulevard|bulevar|esquina|esq|general|gral|estacion|est)$/
const STREET_AFTER = /^(?:al )?\d{2,5}\b/

export function knownPlace(text: string): string | undefined {
  let rest = ` ${plain(text)} `
  const found = new Set<string>()
  for (const { label, key } of KNOWN) {
    for (let at = rest.indexOf(` ${key} `); at >= 0; at = rest.indexOf(` ${key} `)) {
      const before = rest.slice(0, at).trim()
      const after = rest.slice(at + key.length + 2).trim()
      if (!STREET_BEFORE.test(before) && !(STREET_AFTER.test(after) && !/^\d+ (?:amb|dorm|m2|mts|banos?)/.test(after))) found.add(label)
      // Se saca para que «Palermo Chico» no cuente también como «Palermo».
      rest = `${rest.slice(0, at)} | ${rest.slice(at + key.length + 2)}`
    }
  }
  return found.size === 1 ? [...found][0] : undefined
}

/** «departamento.mercadolibre.com.ar/MLA-123-departamento-en-venta-palermo-_JM» → «Palermo». */
export function placeFromListingUrl(url?: string): string | undefined {
  try { return url ? knownPlace(decodeURIComponent(new URL(url).pathname)) : undefined } catch { return undefined }
}
