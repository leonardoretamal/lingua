'use client'

import type { ContextoLlamada, PayloadLlamada, ResultadoEjercicio } from '@lingua/types'
import { Button } from '@lingua/ui/components/button'
import { Card } from '@lingua/ui/components/card'
import { EstadoExito } from '@lingua/ui/components/estado-exito'
import { PhoneIcon } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useRef, useState } from 'react'

import { ProveedorSesionAudio, useSesionAudio } from '@/components/audio/sesion-audio'
import { TuAudio } from '@/components/audio/tu-audio'
import { EjercicioLlamada } from '@/components/lecciones/ejercicio-llamada'
import { limitesLlamada } from '@/lib/llamada-leccion'
import { nombreArchivoRevision } from '@/lib/voz/revision-audio'

interface PropsLlamadaLibre {
  contexto: ContextoLlamada
}

function construirPayload(contexto: ContextoLlamada): PayloadLlamada {
  const basica = contexto.nivelCefr === 'A0'

  return {
    tema: `Llamada sobre ${contexto.unidadTitulo}`,
    situacion: `Conversación libre sobre ${contexto.leccionTitulo} y lo que ya viste en ${contexto.unidadTitulo}.`,
    apertura: basica
      ? {
          coreano: '안녕하세요!',
          romanizacion: 'Annyeonghaseyo!',
          traduccion: '¡Hola!',
        }
      : {
          coreano: '안녕하세요! 오늘 뭐 했어요?',
          romanizacion: 'Annyeonghaseyo! Oneul mwo haesseoyo?',
          traduccion: '¡Hola! ¿Qué hiciste hoy?',
        },
    minimoIntercambios: limitesLlamada(contexto.nivelCefr).min,
  }
}

export function LlamadaLibre({ contexto }: PropsLlamadaLibre) {
  return (
    <ProveedorSesionAudio>
      <LlamadaLibreInterna contexto={contexto} />
    </ProveedorSesionAudio>
  )
}

function LlamadaLibreInterna({ contexto }: PropsLlamadaLibre) {
  const [payload] = useState<PayloadLlamada>(() => construirPayload(contexto))
  const [resultado, setResultado] = useState<ResultadoEjercicio | null>(null)
  const [ronda, setRonda] = useState(0)
  const eventoEnviado = useRef(false)
  const sesionAudio = useSesionAudio()

  // La llamada libre no es una leccion: no da XP ni racha, solo practica.
  // El evento se registra al pulsar Empezar, no al montar la pantalla.
  const iniciarLlamada = useCallback(() => {
    if (eventoEnviado.current) {
      return
    }

    eventoEnviado.current = true
    const cuerpo = new Blob(
      [
        JSON.stringify({
          nombre: 'llamada_iniciada',
          propiedades: { unidadTitulo: contexto.unidadTitulo },
        }),
      ],
      { type: 'application/json' },
    )
    navigator.sendBeacon('/api/analytics', cuerpo)
  }, [contexto.unidadTitulo])

  if (resultado) {
    return (
      <Card className="rounded-xl border-border p-5 text-center shadow-sm ring-0">
        <EstadoExito
          titulo="Llamada terminada"
          descripcion={
            resultado.explicacion ?? 'Practicaste hablar en voz alta. Vuelve cuando quieras.'
          }
          icono={<PhoneIcon aria-hidden="true" />}
        />
        <TuAudio nombreArchivo={nombreArchivoRevision('llamada-libre')} className="mx-auto mt-4" />
        <div className="flex flex-wrap justify-center gap-2 pb-2 pt-4">
          <Button
            className="rounded-full active:scale-[0.98]"
            onClick={() => {
              sesionAudio?.descartar()
              setResultado(null)
              setRonda((actual) => actual + 1)
            }}
          >
            Llamar de nuevo
          </Button>
          <Button
            variant="outline"
            className="rounded-full active:scale-[0.98]"
            nativeButton={false}
            render={<Link href="/panel" />}
            onClick={() => sesionAudio?.descartar()}
          >
            Volver al panel
          </Button>
        </div>
      </Card>
    )
  }

  return (
    <EjercicioLlamada
      key={ronda}
      payload={payload}
      nivel={contexto.nivelCefr}
      contexto={contexto}
      encabezado="Llamada libre"
      bloqueado={false}
      onResultado={setResultado}
      onIniciar={iniciarLlamada}
    />
  )
}
