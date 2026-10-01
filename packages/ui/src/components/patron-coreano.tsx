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
          <g fill="none" stroke="currentColor" strokeWidth="1">
            <path d="M48 6 90 48 48 90 6 48Z" />
            <path d="M48 20 76 48 48 76 20 48Z" />
            <path d="M0 0 6 6M90 90 96 96M96 0l-6 6M0 96l6-6" />
          </g>
          <circle cx="48" cy="48" r="6" fill="none" stroke="currentColor" strokeWidth="1" />
          <circle cx="0" cy="0" r="3" fill="currentColor" opacity="0.5" />
          <circle cx="96" cy="96" r="3" fill="currentColor" opacity="0.5" />
        </pattern>
        <g id={idRoseta}>
          <circle cx="24" cy="24" r="17" fill="none" stroke="currentColor" strokeWidth="1" />
          <circle cx="24" cy="24" r="8" fill="none" stroke="currentColor" strokeWidth="1" />
          <path
            d="M24 3v10M24 35v10M3 24h10M35 24h10M9 9l7 7M32 32l7 7M39 9l-7 7M9 39l7-7"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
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
