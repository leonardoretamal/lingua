'use client'

import type {
  PayloadCompletarHueco,
  PayloadConstruirOracion,
  PayloadDetectarError,
  PayloadEscribirCoreano,
  ValorTexto,
} from '@lingua/types'
import { Input } from '@lingua/ui/components/input'

interface CamposComunes {
  valor: ValorTexto | null
  bloqueado: boolean
  onCambio: (valor: ValorTexto) => void
}

type PropsEjercicioTextoIa = CamposComunes &
  (
    | { tipo: 'escribir-coreano'; payload: PayloadEscribirCoreano }
    | { tipo: 'completar-hueco'; payload: PayloadCompletarHueco }
    | { tipo: 'construir-oracion'; payload: PayloadConstruirOracion }
    | { tipo: 'detectar-error'; payload: PayloadDetectarError }
  )

function Encabezado(props: PropsEjercicioTextoIa) {
  switch (props.tipo) {
    case 'escribir-coreano':
      return (
        <div className="flex flex-col items-center gap-2 text-center">
          <p className="text-sm text-muted-foreground">Escribe esta frase en coreano</p>
          <p className="text-3xl font-semibold tracking-tight">{props.payload.espanol}</p>
          {props.payload.pista ? (
            <p className="text-sm text-muted-foreground">Pista: {props.payload.pista}</p>
          ) : null}
        </div>
      )
    case 'completar-hueco':
      return (
        <div className="flex flex-col items-center gap-2 text-center">
          <p className="text-sm text-muted-foreground">Completa el espacio</p>
          <p className="text-2xl leading-relaxed font-semibold tracking-tight">
            {props.payload.oracionConHueco}
          </p>
          <p className="text-sm text-muted-foreground">{props.payload.traduccion}</p>
        </div>
      )
    case 'construir-oracion':
      return (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">Construye una oración aplicando la regla</p>
          <p className="rounded-xl bg-secondary px-3 py-2 font-mono text-sm">
            {props.payload.reglaNombre}: {props.payload.reglaFormula}
          </p>
          <p className="text-sm">{props.payload.contexto}</p>
          <div className="flex flex-wrap gap-2">
            {props.payload.palabras.map((palabra) => (
              <span key={palabra} className="rounded-xl border px-3 py-1 text-sm">
                {palabra}
              </span>
            ))}
          </div>
        </div>
      )
    case 'detectar-error':
      return (
        <div className="flex flex-col items-center gap-2 text-center">
          <p className="text-sm text-muted-foreground">
            Esta oración tiene un error. Escríbela corregida
          </p>
          <p className="text-2xl leading-relaxed font-semibold tracking-tight">
            {props.payload.oracionConError}
          </p>
          <p className="text-sm text-muted-foreground">{props.payload.traduccion}</p>
          <p className="text-xs text-muted-foreground">
            Regla: {props.payload.reglaNombre} ({props.payload.reglaFormula})
          </p>
        </div>
      )
  }
}

function marcador(tipo: PropsEjercicioTextoIa['tipo']): string {
  switch (tipo) {
    case 'escribir-coreano':
      return 'Escribe en coreano'
    case 'completar-hueco':
      return 'Completa el espacio'
    case 'construir-oracion':
      return 'Escribe la oración'
    case 'detectar-error':
      return 'Escribe la oración corregida'
  }
}

export function EjercicioTextoIa(props: PropsEjercicioTextoIa) {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6">
      <Encabezado {...props} />
      <Input
        value={props.valor?.texto ?? ''}
        disabled={props.bloqueado}
        placeholder={marcador(props.tipo)}
        aria-label={marcador(props.tipo)}
        onChange={(evento) => props.onCambio({ tipo: 'texto', texto: evento.target.value })}
        className="h-12 rounded-xl text-lg"
      />
    </div>
  )
}
