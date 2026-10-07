'use client'

import { cn } from 'cn'
import { useId } from 'react'

interface PropsPatronCoreano {
  className?: string
}

export function PatronCoreano({ className }: PropsPatronCoreano) {
  const idBase = useId()
  const idPatron = `${idBase}-patron`
  const idRoseta = `${idBase}-roseta`

  return (
    <svg aria-hidden="true" focusable="false" className={cn('size-full text-primary', className)}>
      <defs>
        <pattern id={idPatron} width="96" height="96" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="currentColor" strokeWidth="0.75" opacity="0.55">
            <path d="M48 12 84 48 48 84 12 48Z" />
            <path d="M48 26 70 48 48 70 26 48Z" />
          </g>
          <g fill="none" stroke="currentColor" strokeWidth="0.75" opacity="0.3">
            <path d="M0 0 6 6M90 90 96 96M96 0l-6 6M0 96l6-6" />
          </g>
          <circle
            cx="48"
            cy="48"
            r="4"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.75"
            opacity="0.4"
          />
          <circle cx="0" cy="0" r="2" fill="currentColor" opacity="0.28" />
          <circle cx="96" cy="96" r="2" fill="currentColor" opacity="0.28" />
        </pattern>
        <g id={idRoseta}>
          <circle
            cx="24"
            cy="24"
            r="17"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.75"
            opacity="0.5"
          />
          <circle
            cx="24"
            cy="24"
            r="8"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.75"
            opacity="0.4"
          />
          <path
            d="M24 7v8M24 33v8M7 24h8M33 24h8"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.75"
            opacity="0.45"
          />
        </g>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${idPatron})`} />
      <use href={`#${idRoseta}`} x="70" y="40" />
      <use href={`#${idRoseta}`} x="640" y="180" />
      <use href={`#${idRoseta}`} x="360" y="520" />
    </svg>
  )
}
