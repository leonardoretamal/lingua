import { TarjetaSuperficie } from '@lingua/ui/components/tarjeta-superficie'

interface PropsEncabezadoNumeros {
  id: string
  eyebrow: string
  titulo: string
  descripcion: string
}

export function EncabezadoNumeros({ id, eyebrow, titulo, descripcion }: PropsEncabezadoNumeros) {
  return (
    <TarjetaSuperficie className="flex flex-col gap-1 p-4">
      <span className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
        {eyebrow}
      </span>
      <h2
        id={id}
        className="scroll-mt-24 font-display text-lg leading-snug font-semibold tracking-tight"
      >
        {titulo}
      </h2>
      <p className="text-sm text-muted-foreground">{descripcion}</p>
    </TarjetaSuperficie>
  )
}
