import { cn } from 'cn'

interface PropsLogo {
  className?: string
}

export function Logo({ className }: PropsLogo) {
  return (
    <span className={cn('inline-flex items-center gap-2 font-semibold tracking-tight', className)}>
      <svg
        aria-hidden="true"
        viewBox="0 0 32 32"
        fill="currentColor"
        className="size-6 text-primary"
      >
        <path d="M6 4h20a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4h-9l-6.2 4.8a1 1 0 0 1-1.8-.8V24H6a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4Z" />
      </svg>
      <span>Lingua</span>
    </span>
  )
}
