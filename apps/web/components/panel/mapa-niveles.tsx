import { Revelar } from '@lingua/ui/components/revelar'

import type { MapaNiveles } from '@/lib/panel'

import { SeccionNivel } from './seccion-nivel'

interface PropsMapaNiveles {
  mapa: MapaNiveles
}

export function MapaRecorridoNiveles({ mapa }: PropsMapaNiveles) {
  return (
    <div className="flex flex-col gap-3">
      {mapa.niveles.map((nivel, indice) => (
        <Revelar key={nivel.nivelCefr} retraso={indice * 0.05}>
          <SeccionNivel nivel={nivel} />
        </Revelar>
      ))}
    </div>
  )
}
