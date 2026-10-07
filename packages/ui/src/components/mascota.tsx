import { cn } from 'cn'

type ExpresionMascota = 'normal' | 'feliz' | 'animo'

interface PropsMascota {
  tamano?: number
  expresion?: ExpresionMascota
  titulo?: string
  className?: string
}

function Ojos({ expresion }: { expresion: ExpresionMascota }) {
  if (expresion === 'feliz') {
    return (
      <>
        <path
          d="M38 64q7-9 14 0"
          fill="none"
          strokeWidth="3.5"
          strokeLinecap="round"
          className="stroke-foreground"
        />
        <path
          d="M68 64q7-9 14 0"
          fill="none"
          strokeWidth="3.5"
          strokeLinecap="round"
          className="stroke-foreground"
        />
      </>
    )
  }

  if (expresion === 'animo') {
    return (
      <>
        <path
          d="M38 55l12 4"
          fill="none"
          strokeWidth="3"
          strokeLinecap="round"
          className="stroke-foreground"
        />
        <path
          d="M82 55l-12 4"
          fill="none"
          strokeWidth="3"
          strokeLinecap="round"
          className="stroke-foreground"
        />
        <circle cx="45" cy="66" r="4.5" className="fill-foreground" />
        <circle cx="75" cy="66" r="4.5" className="fill-foreground" />
      </>
    )
  }

  return (
    <>
      <circle cx="45" cy="62" r="5.5" className="fill-foreground" />
      <circle cx="75" cy="62" r="5.5" className="fill-foreground" />
      <circle cx="42.5" cy="60" r="1.8" className="fill-background/80" />
      <circle cx="72.5" cy="60" r="1.8" className="fill-background/80" />
    </>
  )
}

function Boca({ expresion }: { expresion: ExpresionMascota }) {
  if (expresion === 'feliz') {
    return (
      <path
        d="M50 78q10 11 20 0"
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
        className="stroke-foreground"
      />
    )
  }

  if (expresion === 'animo') {
    return (
      <path
        d="M55 82h10"
        fill="none"
        strokeWidth="2.5"
        strokeLinecap="round"
        className="stroke-foreground"
      />
    )
  }

  return (
    <>
      <path
        d="M60 77v3"
        fill="none"
        strokeWidth="2.5"
        strokeLinecap="round"
        className="stroke-foreground"
      />
      <path
        d="M60 80q-5 5-9 0"
        fill="none"
        strokeWidth="2.5"
        strokeLinecap="round"
        className="stroke-foreground"
      />
      <path
        d="M60 80q5 5 9 0"
        fill="none"
        strokeWidth="2.5"
        strokeLinecap="round"
        className="stroke-foreground"
      />
    </>
  )
}

export function Mascota({ tamano = 96, expresion = 'normal', titulo, className }: PropsMascota) {
  const accesible = titulo
    ? ({ role: 'img', 'aria-label': titulo } as const)
    : ({ 'aria-hidden': true } as const)

  return (
    <svg
      data-slot="mascota"
      viewBox="0 0 120 120"
      width={tamano}
      height={tamano}
      focusable="false"
      className={cn('shrink-0', className)}
      {...accesible}
    >
      <circle cx="32" cy="32" r="15" className="fill-gold" />
      <circle cx="88" cy="32" r="15" className="fill-gold" />
      <circle cx="32" cy="32" r="7" className="fill-primary" />
      <circle cx="88" cy="32" r="7" className="fill-primary" />
      <circle cx="60" cy="64" r="42" className="fill-gold" />
      <g fill="none" strokeWidth="4" strokeLinecap="round" className="stroke-primary">
        <path d="M52 30v10" />
        <path d="M60 26v12" />
        <path d="M68 30v10" />
      </g>
      <circle cx="30" cy="76" r="7" className="fill-primary/30" />
      <circle cx="90" cy="76" r="7" className="fill-primary/30" />
      <Ojos expresion={expresion} />
      <path d="M55 71h10l-5 6z" strokeLinejoin="round" className="fill-primary" />
      <Boca expresion={expresion} />
      <g fill="none" strokeWidth="2" strokeLinecap="round" className="stroke-foreground/35">
        <path d="M16 68h11" />
        <path d="M16 78h11" />
        <path d="M93 68h11" />
        <path d="M93 78h11" />
      </g>
    </svg>
  )
}
