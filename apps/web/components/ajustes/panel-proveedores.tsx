'use client'

import { Badge } from '@lingua/ui/components/badge'
import { Button } from '@lingua/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lingua/ui/components/card'
import { Revelar } from '@lingua/ui/components/revelar'
import { toast } from '@lingua/ui/components/toast'
import { useState } from 'react'

import { useAccionAsincrona } from '@/hooks/use-accion-asincrona'
import { probarProveedorIa } from '@/lib/ia/cliente'

export interface EstadoIntegraciones {
  nvidia: boolean
  gemini: boolean
  groq: boolean
  ling: boolean
  cohere: boolean
  tts: boolean
}

interface PropsPanelProveedores {
  integraciones: EstadoIntegraciones
}

interface DatosProveedor {
  proveedor: 'nvidia' | 'gemini' | 'groq' | 'ling'
  nombre: string
  descripcion: string
}

const PROVEEDORES: DatosProveedor[] = [
  {
    proveedor: 'nvidia',
    nombre: 'NVIDIA',
    descripcion: 'Proveedor principal: Nemotron 3 Super 120B vía NVIDIA NIM, capa gratuita.',
  },
  {
    proveedor: 'gemini',
    nombre: 'Gemini',
    descripcion: 'Primer respaldo, con Gemini 3.6 Flash.',
  },
  {
    proveedor: 'groq',
    nombre: 'Groq',
    descripcion: 'Segundo respaldo, con GPT OSS 120B.',
  },
  {
    proveedor: 'ling',
    nombre: 'Ling (Vercel)',
    descripcion: 'Tercer respaldo: modelo gratuito de Vercel AI Gateway.',
  },
]

function TarjetaProveedor({ datos, configurado }: { datos: DatosProveedor; configurado: boolean }) {
  const [latencia, setLatencia] = useState<number | null>(null)

  const { ejecutar, cargando } = useAccionAsincrona(async () => {
    try {
      const prueba = await probarProveedorIa(datos.proveedor)
      setLatencia(prueba.latenciaMs)
      toast.add({
        title: `${datos.nombre} respondió`,
        description: `Latencia: ${prueba.latenciaMs} ms`,
        type: 'success',
      })
    } catch (excepcion) {
      setLatencia(null)
      toast.add({
        title: `No se pudo conectar con ${datos.nombre}`,
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    }
  })

  return (
    <Card className="rounded-2xl border border-border/70 bg-card/90 shadow-flotante ring-0 backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-elevada">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>{datos.nombre}</CardTitle>
          {configurado ? (
            <Badge variant="secondary">Configurado</Badge>
          ) : (
            <Badge variant="outline">Sin clave</Badge>
          )}
        </div>
        <CardDescription>{datos.descripcion}</CardDescription>
      </CardHeader>
      <CardContent className="flex items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">
          {latencia !== null ? `Última prueba: ${latencia} ms` : 'Sin probar todavía'}
        </span>
        <Button
          variant="outline"
          size="sm"
          className="rounded-full active:scale-[0.98]"
          disabled={!configurado || cargando}
          onClick={() => void ejecutar()}
        >
          {cargando ? 'Probando...' : 'Probar conexión'}
        </Button>
      </CardContent>
    </Card>
  )
}

export function PanelProveedores({ integraciones }: PropsPanelProveedores) {
  return (
    <div className="flex flex-col gap-4">
      {PROVEEDORES.map((datos, indice) => (
        <Revelar key={datos.proveedor} retraso={indice * 0.06}>
          <TarjetaProveedor datos={datos} configurado={integraciones[datos.proveedor]} />
        </Revelar>
      ))}
      <Revelar retraso={0.24}>
        <Card className="rounded-2xl border border-border/70 bg-card/90 shadow-flotante ring-0 backdrop-blur-sm">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Voz</CardTitle>
              <Badge variant="outline">Informativo</Badge>
            </div>
            <CardDescription>
              Reconocimiento de voz y texto a voz para los ejercicios orales.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span>Cohere Transcribe (reconocimiento)</span>
              {integraciones.cohere ? (
                <Badge variant="secondary">Configurado</Badge>
              ) : (
                <Badge variant="outline">Sin clave</Badge>
              )}
            </div>
            <div className="flex items-center justify-between gap-2">
              <span>Gemini TTS (texto a voz)</span>
              {integraciones.tts ? (
                <Badge variant="secondary">Configurado</Badge>
              ) : (
                <Badge variant="outline">Sin configurar</Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Sin estas integraciones, la app usa el reconocimiento y la voz del navegador como
              respaldo.
            </p>
          </CardContent>
        </Card>
      </Revelar>
    </div>
  )
}
