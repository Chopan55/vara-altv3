/**
 * Lectura de páginas que manda una persona. SOLO servidor.
 *
 * El texto del host no alcanza: un dominio público puede apuntar a una dirección interna, así que se resuelve
 * y se revisa cada dirección antes de pedirlo (y en cada redirección). Queda un margen teórico si el DNS cambia
 * entre la revisión y el pedido; cerrarlo exige un proxy de salida.
 */
import { lookup } from 'node:dns/promises'
import { BlockList, isIP } from 'node:net'
import { detectListingPortal } from './listingSource'

/** Ninguna ficha real pesa esto. */
export const MAX_PAGE_BYTES = 4_000_000

const blocked = new BlockList()
for (const [net, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 4], ['240.0.0.0', 4]] as const) {
  blocked.addSubnet(net, bits, 'ipv4')
}
for (const [net, bits] of [['::', 128], ['::1', 128], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8], ['64:ff9b::', 96], ['2002::', 16]] as const) {
  blocked.addSubnet(net, bits, 'ipv6')
}

export function isPrivateAddress(ip: string): boolean {
  const family = isIP(ip)
  if (!family) return true
  // BlockList ya compara las IPv4 «disfrazadas» (::ffff:a.b.c.d) contra las reglas IPv4.
  return blocked.check(ip, family === 4 ? 'ipv4' : 'ipv6')
}

type Resolve = (host: string) => Promise<{ address: string }[]>

export async function assertPublicHost(url: URL, resolve: Resolve = h => lookup(h, { all: true })): Promise<void> {
  if (url.username || url.password) throw new Error('link con usuario no permitido')
  if (url.port && url.port !== '80' && url.port !== '443') throw new Error('puerto no permitido')
  // Los dominios de los portales conocidos no los controla quien pega el link.
  if (detectListingPortal(url.toString())) return
  const found = await resolve(url.hostname)
  if (!found.length || found.some(a => isPrivateAddress(a.address))) throw new Error('host privado no permitido')
}

/** Lee como mucho `max` bytes del cuerpo y corta la descarga. */
export async function readCapped(res: Response, max: number = MAX_PAGE_BYTES): Promise<string> {
  const reader = res.body?.getReader()
  if (!reader) return (await res.text()).slice(0, max)
  const decoder = new TextDecoder()
  let out = '', read = 0
  while (read < max) {
    const { done, value } = await reader.read()
    if (done) return out + decoder.decode()
    const part = value.subarray(0, max - read)
    read += part.length
    out += decoder.decode(part, { stream: true })
  }
  await reader.cancel().catch(() => undefined)
  return out + decoder.decode()
}
