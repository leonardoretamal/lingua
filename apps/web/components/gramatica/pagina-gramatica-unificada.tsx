import type { NivelCEFR } from '@lingua/types'
import { NIVELES_CEFR, TOTAL_LETRAS_HANGUL, TOTAL_NUMEROS } from '@lingua/config'
import { Badge } from '@lingua/ui/components/badge'
import { Card } from '@lingua/ui/components/card'
import { EncabezadoSeccion } from '@lingua/ui/components/encabezado-seccion'
import { EstadoVacio } from '@lingua/ui/components/estado-vacio'
import { Revelar } from '@lingua/ui/components/revelar'
import { and, asc, count, eq, ilike, isNull, or, type SQL } from 'drizzle-orm'
import { BookOpenIcon, LockIcon, SparklesIcon } from 'lucide-react'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'

import { ListaAlfabeto } from '@/components/alfabeto/lista-alfabeto'
import { FiltrosGramatica } from '@/components/gramatica/filtros-gramatica'
import { ListaReglas, type ReglaListada } from '@/components/gramatica/lista-reglas'
import { PaginacionGramatica } from '@/components/gramatica/paginacion-gramatica'
import { ControlGramaticaProfunda } from '@/components/gramatica/control-gramatica-profunda'
import { SelectorVistasGramatica } from '@/components/gramatica/selector-vistas-gramatica'
import { type VistaGramatica } from '@/components/gramatica/vistas-gramatica'
import { ListaNumeros } from '@/components/numeros/lista-numeros'
import { esquemaReglaGramatical, grammarRules } from '@lingua/db'
import { obtenerBaseDeDatos } from '@/lib/base-de-datos'
import { isFeatureEnabled } from '@/lib/feature-flags'
import { obtenerNivelAlcanzado, obtenerUsuarioXp } from '@/lib/panel'
import { obtenerProgresoReglas, type ProgresoRegla } from '@/lib/progreso-gramatica'
import { obtenerSesion } from '@/lib/sesion'

const REGLAS_POR_PAGINA = 9

const DESCRIPCIONES_REFERENCIA: Record<Exclude<VistaGramatica, 'gramatica'>, string> = {
  numeros: `Los ${TOTAL_NUMEROS} números de cada sistema, con romanización, traducción y audio, más los contadores, las duraciones, la hora, las fechas, los números grandes y los precios.`,
  alfabeto: `Las ${TOTAL_LETRAS_HANGUL} letras del hangul con su pronunciación y un ejemplo. Toca el botón de audio para escucharlas.`,
}

interface PropsPaginaGramaticaUnificada {
  vista: VistaGramatica
  busqueda?: string
  nivel?: NivelCEFR
  pagina?: number
}

interface PropsCabeceraGramatica {
  vista: VistaGramatica
  descripcion: string
  children?: ReactNode
}

function CabeceraGramatica({ vista, descripcion, children }: PropsCabeceraGramatica) {
  return (
    <Revelar>
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold tracking-wide text-primary uppercase">
            Gramática coreana
          </span>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Gramática</h1>
          <p className="text-sm text-muted-foreground">{descripcion}</p>
        </div>
        <SelectorVistasGramatica vista={vista} />
        {children}
      </div>
    </Revelar>
  )
}

export async function PaginaGramaticaUnificada({
  vista,
  busqueda = '',
  nivel,
  pagina = 1,
}: PropsPaginaGramaticaUnificada) {
  const sesion = await obtenerSesion()

  if (!sesion) {
    redirect('/iniciar-sesion')
  }

  if (vista === 'numeros' || vista === 'alfabeto') {
    return (
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <CabeceraGramatica vista={vista} descripcion={DESCRIPCIONES_REFERENCIA[vista]} />
        <Revelar retraso={0.08}>
          {vista === 'numeros' ? <ListaNumeros /> : <ListaAlfabeto />}
        </Revelar>
      </div>
    )
  }

  const [preferencias, nivelAlcanzado, banderaProfunda] = await Promise.all([
    obtenerUsuarioXp(sesion.user.id),
    obtenerNivelAlcanzado(sesion.user.id),
    isFeatureEnabled('gramatica-profunda'),
  ])
  const modoProfundoActivo = banderaProfunda && preferencias.modoGramaticaProfunda
  const indiceAlcanzado = NIVELES_CEFR.indexOf(nivelAlcanzado)
  const nivelSiguiente = NIVELES_CEFR[indiceAlcanzado + 1]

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
        ...(modoProfundoActivo
          ? {
              comparisonEn: grammarRules.comparisonEn,
              comparisonZh: grammarRules.comparisonZh,
              advancedExamples: grammarRules.advancedExamples,
              etymology: grammarRules.etymology,
            }
          : {}),
      })
      .from(grammarRules)
      .where(and(...condiciones))
      .orderBy(asc(grammarRules.cefrLevel), asc(grammarRules.orden), asc(grammarRules.name))
      .limit(REGLAS_POR_PAGINA)
      .offset((pagina - 1) * REGLAS_POR_PAGINA),
  ])

  const total = filasTotal[0]?.total ?? 0
  const totalPaginas = Math.max(1, Math.ceil(total / REGLAS_POR_PAGINA))

  const reglas: ReglaListada[] = []

  for (const fila of filas) {
    // Las reglas bloqueadas nunca llevan campos profundos al cliente.
    const desbloqueada = NIVELES_CEFR.indexOf(fila.nivelCefr) <= indiceAlcanzado
    const conProfundidad = modoProfundoActivo && desbloqueada
    const resultado = esquemaReglaGramatical.safeParse({
      nombre: fila.name,
      formula: fila.formula,
      ejemplos: fila.examples,
      excepciones: fila.exceptions,
      comparacionEs: fila.comparisonEs ?? undefined,
      ...(conProfundidad
        ? {
            comparacionEn: fila.comparisonEn ?? undefined,
            comparacionZh: fila.comparisonZh ?? undefined,
            ejemplosAvanzados: fila.advancedExamples ?? undefined,
            etimologia: fila.etymology ?? undefined,
          }
        : {}),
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

  let progresoPorRegla: Record<string, ProgresoRegla> = {}

  if (reglas.length > 0) {
    progresoPorRegla = await obtenerProgresoReglas(
      sesion.user.id,
      reglas.map((item) => item.id),
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <CabeceraGramatica
        vista={vista}
        descripcion={
          modoProfundoActivo
            ? 'Modo profundo: más ejemplos, comparaciones con inglés y chino, y el origen de cada regla.'
            : 'Todas las reglas del curso, con ejemplos, comparaciones y tu progreso de práctica.'
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">Nivel alcanzado: {nivelAlcanzado}</Badge>
          {modoProfundoActivo ? (
            <Badge variant="periwinkle">
              <SparklesIcon className="size-3" aria-hidden="true" />
              Modo profundo activo
            </Badge>
          ) : null}
        </div>
        {banderaProfunda ? <ControlGramaticaProfunda modoProfundo={modoProfundoActivo} /> : null}
        {nivelSiguiente ? (
          <div className="flex items-start gap-2 rounded-xl border border-border bg-card px-3 py-2">
            <LockIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm text-muted-foreground">
              {`Estás en el nivel ${nivelAlcanzado}. La gramática se desbloquea al avanzar de nivel: completa el nivel ${nivelAlcanzado} para ver la gramática de ${nivelSiguiente}.`}
            </p>
          </div>
        ) : null}
      </CabeceraGramatica>
      <Revelar retraso={0.05}>
        <FiltrosGramatica />
      </Revelar>
      {reglas.length > 0 ? (
        <>
          <ListaReglas
            reglas={reglas}
            modoProfundo={modoProfundoActivo}
            nivelAlcanzado={nivelAlcanzado}
            progresoPorRegla={progresoPorRegla}
          />
          <Revelar retraso={0.1}>
            <PaginacionGramatica pagina={pagina} totalPaginas={totalPaginas} />
          </Revelar>
        </>
      ) : (
        <Revelar retraso={0.05}>
          <Card className="flex flex-col gap-4 rounded-xl border-border p-5 shadow-sm ring-0">
            <EncabezadoSeccion
              kicker="Índice"
              titulo="Sin reglas todavía"
              descripcion="El contenido de gramática llega con las lecciones."
            />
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
          </Card>
        </Revelar>
      )}
    </div>
  )
}
