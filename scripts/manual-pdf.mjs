/**
 * Genera public/manual/Manual_VARA.pdf a partir de la página /como-usar, así el PDF
 * y la web dicen siempre lo mismo. Con el sitio corriendo (npm run dev o start):
 *   node scripts/manual-pdf.mjs [http://localhost:3000]
 * Necesita Playwright con Chromium instalado en la máquina.
 */
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')

const base = process.argv[2] ?? 'http://localhost:3000'
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1000, height: 1400 } })
await page.goto(`${base}/como-usar`, { waitUntil: 'networkidle' })
await page.emulateMedia({ media: 'print' })
// Ajustes solo para el papel: portada a página completa, sin pie del sitio y sin cortar recuadros.
await page.addStyleTag({ content: `
  body, main { background: #fff !important; }
  body > footer { display: none !important; }
  * { box-shadow: none !important; }
  #main-content { padding: 0 !important; max-width: none !important; }
  #main-content > .on-night { min-height: 1230px; display: flex; flex-direction: column; justify-content: center; padding: 72px; }
  h2, h3, h2 + p, h3 + p { break-after: avoid; }
  [class*="border-l-4"], dl > div, li, h3 + p { break-inside: avoid; }
  section > div, section { padding-top: 16px !important; padding-bottom: 16px !important; }
  ol > li .max-w-xl { max-width: 440px; }
  article { padding: 10px 14px !important; }
  article ol { margin-top: 6px !important; }
  article li { margin-top: 2px !important; }
  #funciones .grid, #problemas .grid { gap: 8px; }
  #funciones > div > div + div + div { break-before: page; }
` })
await page.evaluate(async () => {
  await document.fonts.ready
  await Promise.all([...document.images].filter(i => i.loading !== 'lazy').map(i => i.decode().catch(() => {})))
  // Los enlaces del PDF tienen que abrir el sitio, no la máquina donde se generó.
  document.querySelectorAll('a[href^="/"]').forEach(a => a.setAttribute('href', `https://itsvara.com${a.getAttribute('href')}`))
})
await page.pdf({
  path: 'public/manual/Manual_VARA.pdf', format: 'A4', scale: 0.8, printBackground: true, tagged: true,
  margin: { top: '12mm', bottom: '14mm', left: '8mm', right: '8mm' },
  displayHeaderFooter: true, headerTemplate: '<span></span>',
  footerTemplate: '<div style="width:100%;font-size:8px;color:#64748b;text-align:center;font-family:sans-serif">itsvara.com · <span class="pageNumber"></span> de <span class="totalPages"></span></div>',
})
await browser.close()
