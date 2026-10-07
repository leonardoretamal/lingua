import { cn } from 'cn'

interface PropsLogo {
  className?: string
}

export function Logo({ className }: PropsLogo) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 tracking-tight', className)}>
      <span className="grid size-8 shrink-0 place-items-center rounded-[0.75rem] bg-primary text-primary-foreground shadow-glow">
        <svg aria-hidden="true" viewBox="0 0 32 32" className="size-5">
          <mask id="logo-lingua-burbuja">
            <rect width="32" height="32" fill="black" />
            <path
              d="M8.5 5h15a4.5 4.5 0 0 1 4.5 4.5v8a4.5 4.5 0 0 1-4.5 4.5h-6.2l-4.4 4.1a1 1 0 0 1-1.7-.7V22H8.5A4.5 4.5 0 0 1 4 17.5v-8A4.5 4.5 0 0 1 8.5 5Z"
              fill="white"
            />
            <path
              d="M13 9.5V17.5h6"
              fill="none"
              stroke="black"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </mask>
          <rect width="32" height="32" fill="currentColor" mask="url(#logo-lingua-burbuja)" />
        </svg>
      </span>
      <span className="font-display text-lg leading-none font-semibold">Lingua</span>
    </span>
  )
}
