'use client'

import { PestanasPildora } from '@lingua/ui/components/pestanas-pildora'
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs'
import { usePathname, useRouter } from 'next/navigation'

import { ETIQUETAS_VISTA, VISTAS_GRAMATICA, type VistaGramatica } from './vistas-gramatica'

const ITEMS = VISTAS_GRAMATICA.map((valor) => ({
  valor,
  etiqueta: ETIQUETAS_VISTA[valor],
}))

interface PropsSelectorVistasGramatica {
  vista: VistaGramatica
}

export function SelectorVistasGramatica({ vista }: PropsSelectorVistasGramatica) {
  const ruta = usePathname()
  const router = useRouter()
  const [, setEstado] = useQueryStates(
    {
      vista: parseAsStringLiteral(VISTAS_GRAMATICA).withDefault('gramatica'),
      q: parseAsString,
      nivel: parseAsString,
      pagina: parseAsInteger,
      sistema: parseAsString,
    },
    { shallow: false, scroll: false },
  )

  function cambiar(nuevaVista: VistaGramatica) {
    if (nuevaVista === vista) {
      return
    }

    if (ruta === '/gramatica') {
      void setEstado({
        vista: nuevaVista,
        q: null,
        nivel: null,
        pagina: null,
        sistema: null,
      })
      return
    }

    router.push(`/gramatica?vista=${nuevaVista}`)
  }

  return (
    <PestanasPildora<VistaGramatica>
      items={ITEMS}
      valor={vista}
      onCambio={cambiar}
      etiquetaAccesible="Secciones de gramática y referencia"
      className="w-full justify-center rounded-xl sm:w-auto sm:justify-start"
    />
  )
}
