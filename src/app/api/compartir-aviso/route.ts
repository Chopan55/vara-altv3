import { listingSourceUrl } from '@/lib/scrape/listingSource'

export async function POST(request: Request) {
  const destination = new URL('/analizar?compartido=1', request.url)
  if (request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')) {
    const raw = await request.text().catch(() => '')
    if (raw.length <= 16_384) {
      const input = new URLSearchParams(raw)
      const sharedText = input.get('text') ?? ''
      // Android often puts the link in the text field along with the title.
      const link = listingSourceUrl(input.get('url') ?? '')
        ?? listingSourceUrl(sharedText.match(/https?:\/\/[^\s<>"“”]+/i)?.[0] ?? '')
      if (link) destination.searchParams.set('url', link)
    }
  }
  return new Response(null, { status: 303, headers: { Location: destination.toString(), 'Cache-Control': 'no-store' } })
}
