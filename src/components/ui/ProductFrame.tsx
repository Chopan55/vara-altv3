import { cn } from '@/lib/utils'

interface Props {
  src: string
  alt: string
  /** Los datos de las capturas son de ejemplo: se dice siempre. */
  caption?: string
  priority?: boolean
  /** Tamaño real de la imagen: reserva el lugar y evita que la página salte al cargar. */
  width?: number
  height?: number
  /** Muestra una parte concreta de una captura larga sin deformarla. */
  crop?: 'evidence'
  /** Versión vertical para celular (menos de 640 px): una captura de compu ahí no se lee. */
  mobile?: { src: string; width: number; height: number }
  className?: string
}

/** Captura real de VARA enmarcada, con profundidad sutil. El producto es el protagonista. */
export function ProductFrame({ src, alt, caption = 'Datos de ejemplo', priority, width, height, crop, mobile, className }: Props) {
  return (
    <figure className={cn('relative', className)}>
      <div className={cn(
        'overflow-hidden rounded-[var(--radius-card)] border border-line bg-white shadow-[var(--shadow-product)]',
        crop === 'evidence' && 'aspect-[1120/760]',
      )}>
        <picture>
          {mobile && <source media="(max-width: 639px)" srcSet={mobile.src} width={mobile.width} height={mobile.height} />}
          <img src={src} alt={alt} width={width} height={height} decoding="async" fetchPriority={priority ? 'high' : undefined} loading={priority ? 'eager' : 'lazy'} className={cn(
            'block w-full h-auto',
            crop === 'evidence' && 'h-full object-cover object-bottom',
          )} />
        </picture>
      </div>
      {caption && <figcaption className="mt-3 text-xs text-ink-soft">{caption}</figcaption>}
    </figure>
  )
}
