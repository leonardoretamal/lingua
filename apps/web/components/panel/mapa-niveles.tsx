import type { MapaNiveles } from '@/lib/panel'

import { SeccionNivel } from './seccion-nivel'

interface PropsMapaNiveles {
  mapa: MapaNiveles
}

export function MapaRecorridoNiveles({ mapa }: PropsMapaNiveles) {
  return (
    <div className="flex flex-col gap-3">
      {mapa.niveles.map((nivel) => (
        <SeccionNivel key={nivel.nivelCefr} nivel={nivel} />
      ))}
    </div>
  )
}
