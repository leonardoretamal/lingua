import type { ParEmparejar, PayloadEmparejar } from '@lingua/types'

import { barajar } from './barajado'

export type LadoCarta = 'coreano' | 'espanol' | 'audio'

export interface Carta {
  clave: string
  parId: string
  lado: LadoCarta
  texto: string
  secundario?: string
  audioTexto?: string
  etiquetaAudio?: string
}

export interface CartasEmparejar {
  izquierda: Carta[]
  derecha: Carta[]
  modoAudio: boolean
  ladoIzquierda: LadoCarta
  ladoDerecha: LadoCarta
}

export function textoAudio(par: ParEmparejar): string {
  return par.audio ?? par.coreano
}

export function construirCartas(payload: PayloadEmparejar, semilla: string): CartasEmparejar {
  const modoAudio = payload.modo === 'audio'
  const ladoIzquierda: LadoCarta = modoAudio ? 'coreano' : 'espanol'
  const ladoDerecha: LadoCarta = modoAudio ? 'audio' : 'coreano'
  const totalPares = payload.pares.length

  const izquierda: Carta[] = barajar(
    payload.pares.map((par) => ({
      clave: `${par.id}-${ladoIzquierda}`,
      parId: par.id,
      lado: ladoIzquierda,
      texto: modoAudio ? par.coreano : par.espanol,
    })),
    `${semilla}-izquierda`,
  )

  const derecha: Carta[] = barajar(
    payload.pares.map((par) =>
      modoAudio
        ? {
            clave: `${par.id}-${ladoDerecha}`,
            parId: par.id,
            lado: ladoDerecha,
            texto: '',
            audioTexto: textoAudio(par),
          }
        : {
            clave: `${par.id}-${ladoDerecha}`,
            parId: par.id,
            lado: ladoDerecha,
            texto: par.coreano,
            secundario: par.romanizacion,
          },
    ),
    `${semilla}-derecha`,
  ).map((carta, indice) =>
    modoAudio
      ? { ...carta, etiquetaAudio: `Escuchar audio ${indice + 1} de ${totalPares}` }
      : carta,
  )

  return { izquierda, derecha, modoAudio, ladoIzquierda, ladoDerecha }
}
