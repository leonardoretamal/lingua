import { cn } from 'cn'

interface PropsSticker {
  className?: string
  titulo?: string
}

function attrs(titulo?: string) {
  return titulo
    ? ({ role: 'img', 'aria-label': titulo } as const)
    : ({ 'aria-hidden': true } as const)
}

export function Estrella({ className, titulo }: PropsSticker) {
  return (
    <svg
      data-slot="sticker-estrella"
      viewBox="0 0 24 24"
      className={cn('size-4', className)}
      {...attrs(titulo)}
    >
      <path
        d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9z"
        fill="currentColor"
      />
    </svg>
  )
}

export function Destello({ className, titulo }: PropsSticker) {
  return (
    <svg
      data-slot="sticker-destello"
      viewBox="0 0 24 24"
      className={cn('size-4', className)}
      {...attrs(titulo)}
    >
      <path
        d="M12 2c.7 4.6 1.7 5.6 6.3 6.3-4.6.7-5.6 1.7-6.3 6.3-.7-4.6-1.7-5.6-6.3-6.3C10.3 7.6 11.3 6.6 12 2z"
        fill="currentColor"
      />
      <path
        d="M19 15.5c.3 2 .8 2.5 2.8 2.8-2 .3-2.5.8-2.8 2.8-.3-2-.8-2.5-2.8-2.8 2-.3 2.5-.8 2.8-2.8z"
        fill="currentColor"
        opacity="0.75"
      />
    </svg>
  )
}

export function Chispa({ className, titulo }: PropsSticker) {
  return (
    <svg
      data-slot="sticker-chispa"
      viewBox="0 0 24 24"
      className={cn('size-4', className)}
      {...attrs(titulo)}
    >
      <path
        d="M12 4v16M4 12h16M6.5 6.5l11 11M17.5 6.5l-11 11"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function Confeti({ className, titulo }: PropsSticker) {
  return (
    <svg
      data-slot="sticker-confeti"
      viewBox="0 0 24 24"
      className={cn('size-4', className)}
      {...attrs(titulo)}
    >
      <rect
        x="3"
        y="4"
        width="4"
        height="4"
        rx="1"
        fill="currentColor"
        transform="rotate(-18 5 6)"
      />
      <circle cx="16.5" cy="6" r="2" fill="currentColor" opacity="0.85" />
      <path d="M10 13.5l3 5-5-.5z" fill="currentColor" opacity="0.9" />
      <rect
        x="16"
        y="14"
        width="3.5"
        height="3.5"
        rx="1"
        fill="currentColor"
        opacity="0.75"
        transform="rotate(24 17.75 15.75)"
      />
      <circle cx="6" cy="18" r="1.6" fill="currentColor" opacity="0.7" />
    </svg>
  )
}

export function Corazon({ className, titulo }: PropsSticker) {
  return (
    <svg
      data-slot="sticker-corazon"
      viewBox="0 0 24 24"
      className={cn('size-4', className)}
      {...attrs(titulo)}
    >
      <path
        d="M12 20s-7-4.4-7-9.3A4 4 0 0 1 12 8a4 4 0 0 1 7 2.7C19 15.6 12 20 12 20z"
        fill="currentColor"
      />
    </svg>
  )
}
