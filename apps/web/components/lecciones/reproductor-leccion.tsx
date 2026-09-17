'use client'

import { FASE_POR_TIPO, NOMBRES_FASE } from '@lingua/config'
import type { ResultadoEjercicio, ValorEjercicio } from '@lingua/types'
import { Button } from '@lingua/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@lingua/ui/components/dialog'
import { EstadoExito } from '@lingua/ui/components/estado-exito'
import { cn } from '@lingua/ui/lib/utils'
import { BookOpenIcon, XIcon } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

import { BarraProgreso } from '@/components/panel/barra-progreso'
import { corregirEjercicio } from '@/lib/correctores'
import type { EjercicioReproducible, LeccionCompleta } from '@/lib/lecciones'

import { EjercicioEmparejar } from './ejercicio-emparejar'
import { EjercicioOpcionMultiple } from './ejercicio-opcion-multiple'
import { EjercicioOrdenarPalabras } from './ejercicio-ordenar-palabras'
import { FasePresentacion } from './fase-presentacion'
import { PanelGramatica } from './panel-gramatica'

interface PropsReproductorLeccion {
  leccion: LeccionCompleta
}

export function ReproductorLeccion({ leccion }: PropsReproductorLeccion) {
  const [indice, setIndice] = useState(0)
  const [valor, setValor] = useState<ValorEjercicio | null>(null)
  const [resultado, setResultado] = useState<ResultadoEjercicio | null>(null)
  const [resultados, setResultados] = useState<(ResultadoEjercicio | undefined)[]>([])
  const [reinicio, setReinicio] = useState(0)
  const [completado, setCompletado] = useState(false)

  const total = leccion.ejercicios.length
  const ejercicio = leccion.ejercicios[indice]

  if (total === 0) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-sm text-muted-foreground">
          Esta lección todavía no tiene ejercicios disponibles.
        </p>
        <Button nativeButton={false} render={<Link href="/panel" />}>
          Volver al panel
        </Button>
      </div>
    )
  }

  if (completado || !ejercicio) {
    const registrados = resultados.filter((item): item is ResultadoEjercicio => item !== undefined)
    const puntaje = Math.round(
      registrados.reduce((suma, item) => suma + item.puntaje, 0) / Math.max(registrados.length, 1),
    )
    const aprobado = puntaje >= 80

    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6">
        <EstadoExito
          titulo={aprobado ? '¡Lección completada!' : 'Lección terminada'}
          descripcion={`Puntaje: ${puntaje} de 100`}
        />
        {!aprobado ? (
          <p className="max-w-sm text-center text-sm text-muted-foreground">
            Necesitas 80 para aprobar. Puedes repetirla cuando quieras.
          </p>
        ) : null}
        <div className="flex flex-wrap justify-center gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setIndice(0)
              setValor(null)
              setResultado(null)
              setResultados([])
              setReinicio((actual) => actual + 1)
              setCompletado(false)
            }}
          >
            Repetir lección
          </Button>
          <Button nativeButton={false} render={<Link href="/panel" />}>
            Volver al panel
          </Button>
        </div>
      </div>
    )
  }

  const fase = FASE_POR_TIPO[ejercicio.tipo]
  const bloqueado = resultado !== null

  function comprobar() {
    if (!ejercicio || !valor || resultado) {
      return
    }

    const nuevoResultado = corregirEjercicio(ejercicio, valor)
    setResultado(nuevoResultado)
    setResultados((actual) => {
      const copia = [...actual]
      copia[indice] = nuevoResultado
      return copia
    })
  }

  function continuar() {
    if (indice + 1 >= total) {
      setCompletado(true)
      return
    }

    setIndice(indice + 1)
    setValor(null)
    setResultado(null)
  }

  function reintentar() {
    setValor(null)
    setResultado(null)
    setReinicio((actual) => actual + 1)
  }

  function renderizarEjercicio(actual: EjercicioReproducible) {
    switch (actual.tipo) {
      case 'presentacion':
        return <FasePresentacion key={actual.id} payload={actual.payload} />
      case 'escuchar-elegir':
        return (
          <EjercicioOpcionMultiple
            key={actual.id}
            modo="escuchar"
            payload={actual.payload}
            valor={valor?.tipo === 'opcion' ? valor : null}
            bloqueado={bloqueado}
            onCambio={setValor}
          />
        )
      case 'leer-elegir':
        return (
          <EjercicioOpcionMultiple
            key={actual.id}
            modo="leer"
            payload={actual.payload}
            valor={valor?.tipo === 'opcion' ? valor : null}
            bloqueado={bloqueado}
            onCambio={setValor}
          />
        )
      case 'ordenar-palabras':
        return (
          <EjercicioOrdenarPalabras
            key={actual.id}
            payload={actual.payload}
            bloqueado={bloqueado}
            reinicio={reinicio}
            onCambio={setValor}
          />
        )
      case 'emparejar':
        return (
          <EjercicioEmparejar
            key={actual.id}
            payload={actual.payload}
            bloqueado={bloqueado}
            reinicio={reinicio}
            onCambio={setValor}
          />
        )
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b bg-background/95 px-4 py-3 backdrop-blur sm:px-6">
        <div className="mx-auto flex w-full max-w-3xl items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            nativeButton={false}
            render={<Link href="/panel" aria-label="Salir de la lección" />}
          >
            <XIcon />
          </Button>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-sm font-medium">{leccion.titulo}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{NOMBRES_FASE[fase]}</span>
            </div>
            <BarraProgreso progreso={(indice + (resultado ? 1 : 0)) / total} className="h-1.5" />
          </div>
          {leccion.regla ? (
            <Dialog>
              <DialogTrigger render={<Button variant="outline" size="sm" />}>
                <BookOpenIcon />
                <span className="hidden sm:inline">Ver gramática</span>
              </DialogTrigger>
              <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle>Gramática de la lección</DialogTitle>
                  <DialogDescription>{leccion.regla.nombre}</DialogDescription>
                </DialogHeader>
                <PanelGramatica regla={leccion.regla} />
              </DialogContent>
            </Dialog>
          ) : null}
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
        {renderizarEjercicio(ejercicio)}
        {resultado ? (
          <div
            role="status"
            className={cn(
              'rounded-lg border p-3 text-sm',
              resultado.correcto
                ? 'border-success/40 bg-success/10'
                : 'border-destructive/40 bg-destructive/10',
            )}
          >
            <p
              className={cn(
                'font-medium',
                resultado.correcto ? 'text-success' : 'text-destructive',
              )}
            >
              {resultado.correcto ? '¡Correcto!' : 'No es correcto todavía'}
            </p>
            {resultado.explicacion ? (
              <p className="mt-1 text-muted-foreground">{resultado.explicacion}</p>
            ) : null}
          </div>
        ) : null}
      </main>
      <footer className="sticky bottom-0 border-t bg-background/95 px-4 py-4 backdrop-blur sm:px-6">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">
            Ejercicio {indice + 1} de {total}
          </span>
          <div className="flex gap-2">
            {ejercicio.tipo === 'presentacion' ? (
              <Button onClick={continuar}>Continuar</Button>
            ) : resultado ? (
              <>
                {!resultado.correcto ? (
                  <Button variant="outline" onClick={reintentar}>
                    Reintentar
                  </Button>
                ) : null}
                <Button onClick={continuar}>Continuar</Button>
              </>
            ) : (
              <Button onClick={comprobar} disabled={!valor}>
                Comprobar
              </Button>
            )}
          </div>
        </div>
      </footer>
    </div>
  )
}
