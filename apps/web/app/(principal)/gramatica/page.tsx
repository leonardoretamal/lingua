import type { NivelCEFR } from '@lingua/types'
import { Badge } from '@lingua/ui/components/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lingua/ui/components/card'
import { EstadoVacio } from '@lingua/ui/components/estado-vacio'
import { PatronCoreano } from '@lingua/ui/components/patron-coreano'
import { Revelar } from '@lingua/ui/components/revelar'
import { and, asc, count, eq, ilike, isNull, or, type SQL } from 'drizzle-orm'
import { BookOpenIcon, LockIcon, SparklesIcon } from 'lucide-react'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { z } from 'zod'

import { NIVELES_CEFR } from '@lingua/config'
import { FiltrosGramatica } from '@/components/gramatica/filtros-gramatica'
import { ListaReglas, type ReglaListada } from '@/components/gramatica/lista-reglas'
import { PaginacionGramatica } from '@/components/gramatica/paginacion-gramatica'
import { esquemaReglaGramatical, grammarRules } from '@lingua/db'
import { obtenerBaseDeDatos } from '@/lib/base-de-datos'
import { obtenerNivelAlcanzado, obtenerUsuarioXp } from '@/lib/panel'
import { obtenerSesion } from '@/lib/sesion'

const REGLAS_POR_PAGINA = 9

const esquemaNivel = z.enum(['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'])

export const metadata: Metadata = {
  title: 'Gramática',
}

interface PropsPaginaGramatica {
  searchParams: Promise<{ q?: string; nivel?: string; pagina?: string }>
}

export default async function PaginaGramatica({ searchParams }: PropsPaginaGramatica) {
  const sesion = await obtenerSesion()

  if (!sesion) {
    redirect('/iniciar-sesion')
  }

  const parametros = await searchParams
  const busqueda = (parametros.q ?? '').trim().slice(0, 100)
  const nivelParseado = esquemaNivel.safeParse(parametros.nivel)
  const nivel: NivelCEFR | undefined = nivelParseado.success ? nivelParseado.data : undefined
  const pagina = Math.max(1, Number.parseInt(parametros.pagina ?? '1', 10) || 1)

  const baseDeDatos = obtenerBaseDeDatos()
  const condiciones: SQL[] = [isNull(grammarRules.deletedAt)]

  if (busqueda) {
    const patron = `%${busqueda.replace(/[%_\\]/g, '\\$&')}%`
    const filtro = or(ilike(grammarRules.name, patron), ilike(grammarRules.formula, patron))

    if (filtro) {
      condiciones.push(filtro)
    }
  }

  if (nivel) {
    condiciones.push(eq(grammarRules.cefrLevel, nivel))
  }

  const [filasTotal, filas] = await Promise.all([
    baseDeDatos
      .select({ total: count() })
      .from(grammarRules)
      .where(and(...condiciones)),
    baseDeDatos
      .select({
        id: grammarRules.id,
        slug: grammarRules.slug,
        nivelCefr: grammarRules.cefrLevel,
        name: grammarRules.name,
        formula: grammarRules.formula,
        examples: grammarRules.examples,
        exceptions: grammarRules.exceptions,
        comparisonEs: grammarRules.comparisonEs,
        comparisonEn: grammarRules.comparisonEn,
        comparisonZh: grammarRules.comparisonZh,
        advancedExamples: grammarRules.advancedExamples,
        etymology: grammarRules.etymology,
      })
      .from(grammarRules)
      .where(and(...condiciones))
      .orderBy(asc(grammarRules.cefrLevel), asc(grammarRules.orden), asc(grammarRules.name))
      .limit(REGLAS_POR_PAGINA)
      .offset((pagina - 1) * REGLAS_POR_PAGINA),
  ])

  const [preferencias, nivelAlcanzado] = await Promise.all([
    obtenerUsuarioXp(sesion.user.id),
    obtenerNivelAlcanzado(sesion.user.id),
  ])
  const indiceAlcanzado = NIVELES_CEFR.indexOf(nivelAlcanzado)
  const nivelSiguiente = NIVELES_CEFR[indiceAlcanzado + 1]
  const total = filasTotal[0]?.total ?? 0
  const totalPaginas = Math.max(1, Math.ceil(total / REGLAS_POR_PAGINA))

  const reglas: ReglaListada[] = []

  for (const fila of filas) {
    const resultado = esquemaReglaGramatical.safeParse({
      nombre: fila.name,
      formula: fila.formula,
      ejemplos: fila.examples,
      excepciones: fila.exceptions,
      comparacionEs: fila.comparisonEs ?? undefined,
      comparacionEn: fila.comparisonEn ?? undefined,
      comparacionZh: fila.comparisonZh ?? undefined,
      ejemplosAvanzados: fila.advancedExamples ?? undefined,
      etimologia: fila.etymology ?? undefined,
    })

    if (resultado.success) {
      reglas.push({
        id: fila.id,
        slug: fila.slug,
        nivelCefr: fila.nivelCefr,
        regla: resultado.data,
      })
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <Revelar>
        <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-linear-to-br from-primary/10 via-card to-accent/10 p-6 shadow-flotante">
          <PatronCoreano className="pointer-events-none absolute -top-8 -right-8 size-44 opacity-[0.08]" />
          <div className="relative flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold uppercase tracking-wide text-primary">
                Gramática coreana
              </span>
              <h1 className="text-2xl font-semibold tracking-tight">Gramática</h1>
              <p className="text-sm text-muted-foreground">
                {preferencias.modoGramaticaProfunda
                  ? 'Modo profundo: más ejemplos, comparaciones con inglés y chino, y el origen de cada regla.'
                  : 'Todas las reglas del curso, con ejemplos y comparaciones.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">Nivel alcanzado: {nivelAlcanzado}</Badge>
              {preferencias.modoGramaticaProfunda ? (
                <Badge variant="secondary">
                  <SparklesIcon className="size-3" aria-hidden="true" />
                  Modo profundo activo
                </Badge>
              ) : null}
            </div>
            {nivelSiguiente ? (
              <div className="flex items-start gap-2 rounded-xl border border-border/70 bg-background/60 px-3 py-2">
                <LockIcon
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <p className="text-sm text-muted-foreground">
                  {`Estás en el nivel ${nivelAlcanzado}. La gramática se desbloquea al avanzar de nivel: completa el nivel ${nivelAlcanzado} para ver la gramática de ${nivelSiguiente}.`}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </Revelar>
      <Revelar retraso={0.05}>
        <FiltrosGramatica />
      </Revelar>
      {reglas.length > 0 ? (
        <>
          <ListaReglas
            reglas={reglas}
            modoProfundo={preferencias.modoGramaticaProfunda}
            nivelAlcanzado={nivelAlcanzado}
          />
          <Revelar retraso={0.1}>
            <PaginacionGramatica pagina={pagina} totalPaginas={totalPaginas} />
          </Revelar>
        </>
      ) : (
        <Revelar retraso={0.05}>
          <Card className="rounded-2xl border border-border/70 bg-card/90 shadow-flotante ring-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpenIcon className="size-4 text-chart-2" aria-hidden="true" />
                Sin reglas todavía
              </CardTitle>
              <CardDescription>El contenido de gramática llega con las lecciones.</CardDescription>
            </CardHeader>
            <CardContent>
              <EstadoVacio
                titulo={
                  busqueda || nivel
                    ? 'No encontramos reglas con ese filtro'
                    : 'Aún no hay reglas publicadas'
                }
                descripcion={
                  busqueda || nivel
                    ? 'Prueba con otra búsqueda o cambia el nivel.'
                    : 'Cuando el curso tenga reglas, aparecerán en este índice.'
                }
                icono={<BookOpenIcon aria-hidden="true" />}
              />
            </CardContent>
          </Card>
        </Revelar>
      )}
    </div>
  )
}
