'use client'

import { NIVELES_CEFR } from '@lingua/config'
import { TarjetaSuperficie } from '@lingua/ui/components/tarjeta-superficie'
import { Input } from '@lingua/ui/components/input'
import { PestanasPildora } from '@lingua/ui/components/pestanas-pildora'
import { SearchIcon } from 'lucide-react'
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs'
import { useEffect, useState } from 'react'

import { useDebounce } from '@/hooks/use-debounce'

const OPCIONES_NIVEL = ['todos', ...NIVELES_CEFR] as const

type NivelFiltro = (typeof OPCIONES_NIVEL)[number]

const ITEMS_NIVEL = OPCIONES_NIVEL.map((opcion) => ({
  valor: opcion,
  etiqueta: opcion === 'todos' ? 'Todos' : opcion,
}))

export function FiltrosGramatica() {
  const [filtros, setFiltros] = useQueryStates(
    {
      q: parseAsString.withDefault(''),
      nivel: parseAsStringLiteral(OPCIONES_NIVEL).withDefault('todos'),
      pagina: parseAsInteger.withDefault(1),
    },
    { shallow: false, scroll: false },
  )
  const [texto, setTexto] = useState(filtros.q)
  const textoDiferido = useDebounce(texto, 350)

  useEffect(() => {
    setTexto(filtros.q)
  }, [filtros.q])

  useEffect(() => {
    if (textoDiferido === filtros.q) {
      return
    }

    void setFiltros({ q: textoDiferido, pagina: 1 })
  }, [textoDiferido, filtros.q, setFiltros])

  return (
    <TarjetaSuperficie className="flex flex-col gap-3 p-3 sm:p-4">
      <div className="relative">
        <SearchIcon
          className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          value={texto}
          onChange={(evento) => setTexto(evento.target.value)}
          placeholder="Buscar regla o fórmula"
          aria-label="Buscar regla"
          className="h-11 rounded-xl pl-9 transition-all duration-200 hover:border-ring/40"
        />
      </div>
      <PestanasPildora<NivelFiltro>
        items={ITEMS_NIVEL}
        valor={filtros.nivel}
        onCambio={(valor) => void setFiltros({ nivel: valor, pagina: 1 })}
        etiquetaAccesible="Filtrar por nivel"
        className="w-full flex-wrap justify-center rounded-xl"
      />
    </TarjetaSuperficie>
  )
}
