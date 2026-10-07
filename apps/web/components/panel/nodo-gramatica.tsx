import type { ReglaNodo } from '@/lib/panel'
import { BookOpenIcon } from 'lucide-react'
import Link from 'next/link'

interface PropsNodoGramatica {
  regla: ReglaNodo
}

export function NodoGramatica({ regla }: PropsNodoGramatica) {
  return (
    <Link
      href={`/gramatica?q=${encodeURIComponent(regla.nombre)}`}
      className="flex items-start gap-3 rounded-2xl border border-dashed border-border/70 bg-muted/25 px-3.5 py-2.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-periwinkle/40 hover:bg-periwinkle/5"
    >
      <span
        className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-periwinkle/12 text-periwinkle"
        aria-hidden="true"
      >
        <BookOpenIcon className="size-4" />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="text-[0.7rem] font-semibold uppercase tracking-wide text-periwinkle">
          Gramática
        </span>
        <span className="truncate text-sm font-medium">{regla.nombre}</span>
        <span className="line-clamp-2 text-xs text-muted-foreground">{regla.formula}</span>
      </span>
    </Link>
  )
}
