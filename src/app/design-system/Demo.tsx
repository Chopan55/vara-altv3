'use client'
import { useState } from 'react'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Input, Select } from '@/components/ui/Field'
import { PastelCard, type PastelTone } from '@/components/ui/PastelCard'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Table } from '@/components/ui/Table'
import { Tabs } from '@/components/ui/Tabs'
import { Modal } from '@/components/ui/Modal'
import { Toast } from '@/components/ui/Toast'
import { EmptyState } from '@/components/ui/EmptyState'
import { Inbox } from 'lucide-react'

const SWATCHES = [
  ['brand-700', 'bg-brand-700'], ['brand-600', 'bg-brand-600'], ['brand-100', 'bg-brand-100'],
  ['sun', 'bg-sun'], ['night', 'bg-night'], ['cream', 'bg-cream'], ['cream-deep', 'bg-cream-deep'],
  ['pastel-lilac', 'bg-pastel-lilac'], ['pastel-rose', 'bg-pastel-rose'], ['pastel-sky', 'bg-pastel-sky'],
  ['pastel-mint', 'bg-pastel-mint'], ['ok', 'bg-ok'], ['warn', 'bg-warn'], ['danger', 'bg-danger'],
] as const
const TONES: PastelTone[] = ['lilac', 'rose', 'sky', 'mint', 'sand']

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 border-t border-cream-line pt-8">
      <h2 className="text-2xl font-bold [font-family:var(--font-family-serif)]">{title}</h2>
      {children}
    </section>
  )
}

export function DesignSystemDemo() {
  const [tab, setTab] = useState('comprar')
  const [chip, setChip] = useState(true)
  const [modal, setModal] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  return (
    <main className="home-warm min-h-screen px-4 py-10 text-ink">
      <div className="mx-auto max-w-5xl space-y-10">
        <header className="space-y-2">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">Interno · no se publica</p>
          <h1 className="text-4xl font-bold [font-family:var(--font-family-serif)] sm:text-5xl">Sistema de diseño VARA</h1>
          <p className="max-w-2xl text-ink-soft">Noche, menta y amarillo, sobre fondo claro. Todo sale de <code>src/styles/tokens.css</code>.</p>
        </header>

        <Block title="Colores">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {SWATCHES.map(([name, cls]) => (
              <li key={name} className="space-y-1.5">
                <div className={`h-16 rounded-[var(--radius-btn)] border border-cream-line ${cls}`} />
                <p className="text-xs font-medium">{name}</p>
              </li>
            ))}
          </ul>
        </Block>

        <Block title="Tipografía">
          <p className="text-5xl font-bold [font-family:var(--font-family-serif)]">Comprá sin nervios</p>
          <p className="text-3xl font-bold [font-family:var(--font-family-serif)]">Un asesor en cada paso</p>
          <p className="max-w-xl text-base">Cuerpo en Inter 16/24. Llavecita te acompaña y el escribano tiene la última palabra.</p>
        </Block>

        <Block title="Botones">
          <div className="flex flex-wrap gap-3">
            <Button>Primario</Button>
            <span className="rounded-xl bg-brand-700 p-1"><Button variant="sun">Blanco (sobre cobalto)</Button></span>
            <Button variant="dark">Oscuro</Button>
            <Button variant="secondary">Secundario</Button>
            <Button variant="ghost">Fantasma</Button>
            <Button disabled>Deshabilitado</Button>
            <ButtonLink href="#" size="lg">Enlace grande</ButtonLink>
          </div>
        </Block>

        <Block title="Pastillas, estados y pestañas">
          <div className="flex flex-wrap items-center gap-3">
            <Chip>Etiqueta</Chip>
            <Chip selected={chip} onClick={() => setChip(v => !v)}>Filtro activable</Chip>
            <StatusBadge tone="ok">Completo</StatusBadge>
            <StatusBadge tone="warn">Falta documento</StatusBadge>
            <StatusBadge tone="danger">Bloqueado</StatusBadge>
            <StatusBadge tone="info">En revisión</StatusBadge>
            <StatusBadge tone="brand">VARA Visit</StatusBadge>
          </div>
          <Tabs tabs={[{ id: 'comprar', label: 'Comprar' }, { id: 'vender', label: 'Vender' }]} value={tab} onChange={setTab} />
          <p className="text-sm text-ink-soft">Pestaña activa: {tab}</p>
        </Block>

        <Block title="Tarjetas pastel (borde inferior «pegado»)">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TONES.map(t => (
              <PastelCard key={t} as="li" tone={t}>
                <h3 className="text-lg font-bold">Función · {t}</h3>
                <p className="mt-1 text-sm">Texto ink sobre pastel, contraste alto. Un mockup propio va acá.</p>
              </PastelCard>
            ))}
          </ul>
        </Block>

        <Block title="Formulario">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Tu nombre" placeholder="Cómo te llamamos" hint="Solo para saludarte." />
            <Input label="Email" type="email" defaultValue="mal@" error="Revisá el email: falta el dominio." />
            <Select label="Provincia" defaultValue=""><option value="" disabled>Elegí una</option><option>Buenos Aires</option><option>CABA</option></Select>
          </div>
        </Block>

        <Block title="Tabla">
          <Table caption="Operaciones de ejemplo" head={['Propiedad', 'Estado', 'Próximo paso']}>
            <tr><td className="px-4 py-3">Depto 3 amb. (ejemplo)</td><td className="px-4 py-3"><StatusBadge tone="warn">Falta documento</StatusBadge></td><td className="px-4 py-3">Subir el título</td></tr>
            <tr><td className="px-4 py-3">Casa Pilar (ejemplo)</td><td className="px-4 py-3"><StatusBadge tone="ok">Completo</StatusBadge></td><td className="px-4 py-3">Agendar escribano</td></tr>
          </Table>
        </Block>

        <Block title="Skeleton, modal, aviso y estado vacío">
          <div className="space-y-2"><Skeleton className="h-5 w-2/3" /><Skeleton className="h-5 w-1/2" /></div>
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => setModal(true)}>Abrir modal</Button>
            <Button variant="secondary" onClick={() => setToast('Guardado. Podés seguir cuando quieras.')}>Mostrar aviso</Button>
          </div>
          <EmptyState icon={Inbox} title="Todavía no hay interesados" description="Cuando alguien pida ver tu propiedad, aparece acá." primary={{ label: 'Compartir mi publicación', href: '#' }} />
        </Block>
      </div>
      <Modal open={modal} onClose={() => setModal(false)} title="¿Seguimos?">
        <p className="text-sm">Esto es un modal de ejemplo. Se cierra con Escape, con la cruz o tocando afuera.</p>
        <div className="mt-4 flex justify-end"><Button onClick={() => setModal(false)}>Listo</Button></div>
      </Modal>
      <Toast message={toast} onDone={() => setToast(null)} />
    </main>
  )
}
