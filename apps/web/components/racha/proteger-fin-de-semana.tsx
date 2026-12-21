'use client'

import { Button } from '@lingua/ui/components/button'
import { DialogoConfirmacion } from '@lingua/ui/components/dialogo-confirmacion'
import { toast } from '@lingua/ui/components/toast'
import { LockIcon, ShieldCheckIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

import { useAccionAsincrona } from '@/hooks/use-accion-asincrona'
import { peticionJson } from '@/lib/peticion-json'
import {
  esquemaRespuestaProtegerRacha,
  type ResumenProteccionRacha,
} from '@/lib/proteccion-racha-esquemas'

interface PropsProtegerFinDeSemana {
  resumen: ResumenProteccionRacha
}

function textDePuntos(puntos: number): string {
  return puntos === 1 ? '1 punto' : `${puntos} puntos`
}

export function ProtegerFinDeSemana({ resumen }: PropsProtegerFinDeSemana) {
  const router = useRouter()
  const [resumenActual, setResumenActual] = useState(resumen)

  useEffect(() => {
    setResumenActual(resumen)
  }, [resumen])

  const { ejecutar, cargando } = useAccionAsincrona(async () => {
    try {
      const datos = await peticionJson('/api/racha/proteger', {
        sabado: resumenActual.proximoFinDeSemana.sabado,
      })
      const resultado = esquemaRespuestaProtegerRacha.safeParse(datos)

      if (!resultado.success) {
        throw new Error('La respuesta no tuvo el formato esperado')
      }

      setResumenActual(resultado.data.resumen)
      router.refresh()
      toast.add({
        title: 'Fin de semana protegido',
        description: `${resultado.data.resumen.proximoFinDeSemana.etiqueta} queda cubierto. Te quedan ${textDePuntos(resultado.data.resumen.puntos)} de protección.`,
        type: 'success',
      })
    } catch (excepcion) {
      router.refresh()
      toast.add({
        title: 'No se pudo proteger el fin de semana',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    }
  })

  const { protegido, etiqueta } = resumenActual.proximoFinDeSemana

  if (protegido) {
    return (
      <Button type="button" variant="outline" className="min-h-11 rounded-full" disabled>
        <ShieldCheckIcon aria-hidden="true" />
        Fin de semana protegido
      </Button>
    )
  }

  if (!resumenActual.puedeCanjear) {
    const texto =
      resumenActual.faltanPuntos === 1
        ? 'Falta 1 punto para proteger'
        : `Faltan ${resumenActual.faltanPuntos} puntos para proteger`

    return (
      <Button type="button" variant="outline" className="min-h-11 rounded-full" disabled>
        <LockIcon aria-hidden="true" />
        {cargando ? 'Procesando...' : texto}
      </Button>
    )
  }

  const restante = resumenActual.puntos - resumenActual.costoFinDeSemana

  return (
    <DialogoConfirmacion
      titulo="Proteger el próximo fin de semana"
      descripcion={`Vas a gastar ${textDePuntos(resumenActual.costoFinDeSemana)} de protección para cubrir el fin de semana: ${etiqueta}. Te quedarán ${textDePuntos(restante)}.`}
      textoConfirmar="Proteger fin de semana"
      textoCancelar="Cancelar"
      cargando={cargando}
      onConfirmar={() => void ejecutar()}
      disparador={
        <Button
          type="button"
          className="min-h-11 rounded-full active:scale-[0.98]"
          disabled={cargando}
        >
          <ShieldCheckIcon aria-hidden="true" />
          {cargando ? 'Protegiendo...' : 'Proteger fin de semana'}
        </Button>
      }
    />
  )
}
