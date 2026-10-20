import { readdirSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { and, eq, inArray, sql } from 'drizzle-orm'
import { z } from 'zod'

import type { BaseDeDatos } from './cliente'
import { courses, exercises, grammarRules, lessonGrammar, lessons, units } from './esquema'
import {
  esquemaCursoContenido,
  esquemaLeccionesContenido,
  esquemaReglaContenido,
} from './validacion/contenido'

function leerJson<T>(ruta: URL, esquema: z.ZodType<T>): T {
  const contenido: unknown = JSON.parse(readFileSync(ruta, 'utf8'))
  return esquema.parse(contenido)
}

function archivosJson(directorio: URL): URL[] {
  const ruta = fileURLToPath(directorio)

  return readdirSync(ruta)
    .filter((nombre) => nombre.endsWith('.json'))
    .sort()
    .map((nombre) => pathToFileURL(join(ruta, nombre)))
}

function subdirectorios(directorio: URL): URL[] {
  const ruta = fileURLToPath(directorio)

  return readdirSync(ruta, { withFileTypes: true })
    .filter((entrada) => entrada.isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((entrada) => pathToFileURL(join(ruta, entrada.name)))
}

const NIVELES_CONTENIDO = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const
type NivelContenido = (typeof NIVELES_CONTENIDO)[number]

function esNivelContenido(valor: string): valor is NivelContenido {
  return (NIVELES_CONTENIDO as readonly string[]).includes(valor)
}

// SEED_NIVELES permite sembrar solo algunos niveles, por ejemplo A0,A1.
// Sin la variable se conserva el comportamiento anterior: se leen todos.
function nivelesDeSemilla(): Set<NivelContenido> | null {
  const valor = process.env.SEED_NIVELES?.trim()

  if (!valor) {
    return null
  }

  const niveles = new Set<NivelContenido>()
  const invalidos: string[] = []

  for (const parte of valor.split(',')) {
    const nivel = parte.trim().toUpperCase()

    if (nivel.length === 0) {
      continue
    }

    if (esNivelContenido(nivel)) {
      niveles.add(nivel)
    } else {
      invalidos.push(parte.trim())
    }
  }

  if (invalidos.length > 0) {
    throw new Error(
      `SEED_NIVELES contiene niveles desconocidos: ${invalidos.join(', ')}. Usa A0, A1, A2, B1, B2, C1 o C2`,
    )
  }

  if (niveles.size === 0) {
    throw new Error('SEED_NIVELES no contiene ningún nivel válido')
  }

  return niveles
}

function archivosJsonDeNiveles(directorio: URL, niveles: Set<NivelContenido> | null): URL[] {
  return subdirectorios(directorio)
    .filter((nivel) => {
      if (!niveles) {
        return true
      }

      const nombre = basename(fileURLToPath(nivel)).toUpperCase()

      return esNivelContenido(nombre) && niveles.has(nombre)
    })
    .flatMap((nivel) => archivosJson(nivel))
}

type FormalidadEjercicio = 'formal' | 'informal' | 'a_mayor' | 'a_amigo'

function formalityDesdePayload(payload: unknown): FormalidadEjercicio | null {
  if (typeof payload !== 'object' || payload === null || !('formalidad' in payload)) {
    return null
  }

  const formalidad = payload.formalidad

  switch (formalidad) {
    case 'formal':
      return 'formal'
    case 'informal':
      return 'informal'
    case 'a-un-mayor':
      return 'a_mayor'
    case 'a-un-amigo':
      return 'a_amigo'
    default:
      return null
  }
}

// Serializa un valor JSON con claves ordenadas para comparar el contenido real de
// un ejercicio sin depender del orden de claves que devuelve jsonb de Postgres.
function cadenaEstable(valor: unknown): string {
  if (valor === null || typeof valor !== 'object') {
    return JSON.stringify(valor) ?? 'null'
  }

  if (Array.isArray(valor)) {
    return `[${valor.map((elemento) => cadenaEstable(elemento)).join(',')}]`
  }

  const entradas = Object.entries(valor).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))

  return `{${entradas.map(([clave, subvalor]) => `${JSON.stringify(clave)}:${cadenaEstable(subvalor)}`).join(',')}}`
}

export async function sembrarContenido(baseDeDatos: BaseDeDatos) {
  const inicio = Date.now()

  // La validacion Zod de todos los JSON ocurre antes de escribir, igual que antes
  // pero por adelantado: si un archivo trae datos invalidos no se escribe nada.
  const niveles = nivelesDeSemilla()

  if (niveles) {
    console.log(`Sembrando solo los niveles: ${[...niveles].join(', ')}`)
  }

  const reglas = archivosJsonDeNiveles(new URL('../seeds/gramatica', import.meta.url), niveles).map(
    (ruta) => leerJson(ruta, esquemaReglaContenido),
  )
  const cursos = archivosJson(new URL('../seeds/cursos', import.meta.url))
    .map((ruta) => leerJson(ruta, esquemaCursoContenido))
    .filter((curso) => !niveles || niveles.has(curso.targetLevel))
  const archivosLecciones = archivosJsonDeNiveles(
    new URL('../seeds/lecciones', import.meta.url),
    niveles,
  ).map((ruta) => leerJson(ruta, esquemaLeccionesContenido))

  // Lote 1: reglas gramaticales con la misma clave de upsert (slug) y los mismos
  // campos de antes. El set usa excluded para que cada fila conserve sus valores.
  const idPorRegla = await baseDeDatos.transaction(async (tx) => {
    if (reglas.length > 0) {
      await tx
        .insert(grammarRules)
        .values(
          reglas.map((regla) => ({
            cefrLevel: regla.cefrLevel,
            slug: regla.slug,
            name: regla.nombre,
            formula: regla.formula,
            examples: regla.ejemplos,
            exceptions: regla.excepciones,
            comparisonEs: regla.comparacionEs ?? null,
            comparisonEn: regla.comparacionEn ?? null,
            comparisonZh: regla.comparacionZh ?? null,
            advancedExamples: regla.ejemplosAvanzados ?? [],
            etymology: regla.etimologia ?? null,
            orden: regla.orden,
          })),
        )
        .onConflictDoUpdate({
          target: grammarRules.slug,
          set: {
            cefrLevel: sql`excluded.cefr_level`,
            name: sql`excluded.name`,
            formula: sql`excluded.formula`,
            examples: sql`excluded.examples`,
            exceptions: sql`excluded.exceptions`,
            comparisonEs: sql`excluded.comparison_es`,
            comparisonEn: sql`excluded.comparison_en`,
            comparisonZh: sql`excluded.comparison_zh`,
            advancedExamples: sql`excluded.advanced_examples`,
            etymology: sql`excluded.etymology`,
            orden: sql`excluded.orden`,
            deletedAt: null,
          },
        })
    }

    const filas = await tx
      .select({ id: grammarRules.id, slug: grammarRules.slug })
      .from(grammarRules)

    return new Map(filas.map((fila) => [fila.slug, fila.id]))
  })

  // Lote 2: cursos y unidades con sus mismas claves de upsert (slug, y courseId
  // mas slug). Una sola transaccion para todo el lote.
  const { idPorCurso, idPorUnidad } = await baseDeDatos.transaction(async (tx) => {
    const filasCursos =
      cursos.length > 0
        ? await tx
            .insert(courses)
            .values(
              cursos.map((curso) => ({
                sourceLanguage: curso.sourceLanguage,
                targetLanguage: curso.targetLanguage,
                targetLevel: curso.targetLevel,
                slug: curso.slug,
                title: curso.titulo,
                description: curso.descripcion ?? null,
                isActive: true,
              })),
            )
            .onConflictDoUpdate({
              target: courses.slug,
              set: {
                sourceLanguage: sql`excluded.source_language`,
                targetLanguage: sql`excluded.target_language`,
                targetLevel: sql`excluded.target_level`,
                title: sql`excluded.title`,
                description: sql`excluded.description`,
                isActive: true,
              },
            })
            .returning({ id: courses.id, slug: courses.slug })
        : []
    const porCurso = new Map(filasCursos.map((fila) => [fila.slug, fila.id]))

    const filasUnidades = cursos.flatMap((curso) => {
      const idCurso = porCurso.get(curso.slug)

      if (!idCurso) {
        throw new Error(`No se pudo sembrar el curso ${curso.slug}`)
      }

      return curso.unidades.map((unidad) => ({
        courseId: idCurso,
        cefrLevel: unidad.cefrLevel,
        topikLevel: unidad.topikLevel,
        orden: unidad.orden,
        titulo: unidad.titulo,
        slug: unidad.slug,
        descripcion: unidad.descripcion ?? null,
      }))
    })

    if (filasUnidades.length > 0) {
      await tx
        .insert(units)
        .values(filasUnidades)
        .onConflictDoUpdate({
          target: [units.courseId, units.slug],
          set: {
            cefrLevel: sql`excluded.cefr_level`,
            topikLevel: sql`excluded.topik_level`,
            orden: sql`excluded.orden`,
            titulo: sql`excluded.titulo`,
            descripcion: sql`excluded.descripcion`,
          },
        })
    }

    const idsCursos = [...porCurso.values()]
    const filasUnidadesSembradas =
      idsCursos.length > 0
        ? await tx
            .select({
              id: units.id,
              courseId: units.courseId,
              slug: units.slug,
              cefrLevel: units.cefrLevel,
            })
            .from(units)
            .where(inArray(units.courseId, idsCursos))
        : []

    const porUnidad = new Map(
      filasUnidadesSembradas.map((fila) => [
        `${fila.courseId}|${fila.slug}`,
        { id: fila.id, cefrLevel: fila.cefrLevel },
      ]),
    )

    return { idPorCurso: porCurso, idPorUnidad: porUnidad }
  })

  // Se resuelven todas las referencias de los archivos de lecciones antes de
  // escribir, con los mismos mensajes de error de antes.
  const leccionesDeseadas: {
    unitId: string
    cefrLevel: 'A0' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'
    difficulty: number
    orden: number
    tipo: string
    intencion: string
    duracionMinutos: number
    titulo: string
    slug: string
  }[] = []
  const ejerciciosDeseados = new Map<
    string,
    {
      cefrLevel: 'A0' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'
      tipo:
        | 'presentacion'
        | 'escuchar-elegir'
        | 'leer-elegir'
        | 'ordenar-palabras'
        | 'emparejar'
        | 'escribir-coreano'
        | 'completar-hueco'
        | 'pronunciar'
        | 'dictado'
        | 'conversacion'
        | 'test-mixto'
        | 'construir-oracion'
        | 'detectar-error'
        | 'lectura'
        | 'gramatica'
        | 'llamada'
        | 'highlighter'
        | 'true-false'
      formality: FormalidadEjercicio | null
      difficulty: number
      orden: number
      payload: Record<string, unknown>
    }[]
  >()
  const reglaPorLeccion = new Map<string, string | null>()

  for (const archivo of archivosLecciones) {
    const idCurso = idPorCurso.get(archivo.cursoSlug)

    if (!idCurso) {
      throw new Error(`No existe el curso ${archivo.cursoSlug}`)
    }

    const unidad = idPorUnidad.get(`${idCurso}|${archivo.unidadSlug}`)

    if (!unidad) {
      throw new Error(`No existe la unidad ${archivo.unidadSlug} en ${archivo.cursoSlug}`)
    }

    for (const leccion of archivo.lecciones) {
      const claveLeccion = `${unidad.id}|${leccion.slug}`
      leccionesDeseadas.push({
        unitId: unidad.id,
        cefrLevel: unidad.cefrLevel,
        difficulty: leccion.dificultad,
        orden: leccion.orden,
        tipo: leccion.tipo,
        intencion: leccion.intencion,
        duracionMinutos: leccion.duracionMinutos,
        titulo: leccion.titulo,
        slug: leccion.slug,
      })

      ejerciciosDeseados.set(
        claveLeccion,
        leccion.ejercicios.map((ejercicio) => ({
          cefrLevel: unidad.cefrLevel,
          tipo: ejercicio.tipo,
          formality: ejercicio.formality ?? formalityDesdePayload(ejercicio.payload) ?? null,
          difficulty: ejercicio.difficulty ?? leccion.dificultad,
          orden: ejercicio.orden,
          payload: { ...ejercicio.payload },
        })),
      )

      if (!leccion.reglaSlug) {
        // Las lecciones de chat y de llamada no enlazan regla: se limpia
        // cualquier asociacion previa y se deja la leccion sin gramatica.
        reglaPorLeccion.set(claveLeccion, null)
        continue
      }

      const idRegla = idPorRegla.get(leccion.reglaSlug)

      if (!idRegla) {
        throw new Error(`No existe la regla ${leccion.reglaSlug} para la lección ${leccion.slug}`)
      }

      reglaPorLeccion.set(claveLeccion, idRegla)
    }
  }

  // Lote 3: lecciones con la misma clave de upsert (unitId mas slug). El upsert
  // por lote conserva los ids existentes igual que el upsert por fila.
  const idPorLeccion = await baseDeDatos.transaction(async (tx) => {
    const filas =
      leccionesDeseadas.length > 0
        ? await tx
            .insert(lessons)
            .values(leccionesDeseadas)
            .onConflictDoUpdate({
              target: [lessons.unitId, lessons.slug],
              set: {
                cefrLevel: sql`excluded.cefr_level`,
                difficulty: sql`excluded.difficulty`,
                orden: sql`excluded.orden`,
                tipo: sql`excluded.tipo`,
                intencion: sql`excluded.intencion`,
                duracionMinutos: sql`excluded.duracion_minutos`,
                titulo: sql`excluded.titulo`,
                deletedAt: null,
              },
            })
            .returning({ id: lessons.id, unitId: lessons.unitId, slug: lessons.slug })
        : []

    const mapa = new Map(filas.map((fila) => [`${fila.unitId}|${fila.slug}`, fila.id]))

    for (const leccion of leccionesDeseadas) {
      if (!mapa.has(`${leccion.unitId}|${leccion.slug}`)) {
        throw new Error(`No se pudo sembrar la lección ${leccion.slug}`)
      }
    }

    return mapa
  })

  // Lote 4: ejercicios y enlaces de gramatica. Los ids de ejercicios se
  // conservan por (lessonId, orden) como antes, para no romper las tarjetas de
  // repaso; solo se escribe lo que cambio respecto a la base.
  type ValoresEjercicioSemilla = {
    lessonId: string
    cefrLevel: 'A0' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'
    tipo:
      | 'presentacion'
      | 'escuchar-elegir'
      | 'leer-elegir'
      | 'ordenar-palabras'
      | 'emparejar'
      | 'escribir-coreano'
      | 'completar-hueco'
      | 'pronunciar'
      | 'dictado'
      | 'conversacion'
      | 'test-mixto'
      | 'construir-oracion'
      | 'detectar-error'
      | 'lectura'
      | 'gramatica'
      | 'llamada'
      | 'highlighter'
      | 'true-false'
    formality: FormalidadEjercicio | null
    difficulty: number
    orden: number
    payload: Record<string, unknown>
  }

  await baseDeDatos.transaction(async (tx) => {
    const idsLecciones = [...idPorLeccion.values()]

    const existentes =
      idsLecciones.length > 0
        ? await tx
            .select({
              id: exercises.id,
              lessonId: exercises.lessonId,
              cefrLevel: exercises.cefrLevel,
              tipo: exercises.tipo,
              formality: exercises.formality,
              difficulty: exercises.difficulty,
              orden: exercises.orden,
              payload: exercises.payload,
            })
            .from(exercises)
            .where(inArray(exercises.lessonId, idsLecciones))
        : []

    const idPorOrden = new Map(
      existentes.map((fila) => [`${fila.lessonId}|${fila.orden}`, fila.id]),
    )
    const huellaPorOrden = new Map(
      existentes.map((fila) => [
        `${fila.lessonId}|${fila.orden}`,
        `${fila.lessonId}|${fila.cefrLevel}|${fila.tipo}|${String(fila.formality)}|${fila.difficulty}|${fila.orden}|${cadenaEstable(fila.payload)}`,
      ]),
    )
    const ordenesDeseados = new Map<string, Set<number>>()
    const paraInsertar: ValoresEjercicioSemilla[] = []
    const paraActualizar: (ValoresEjercicioSemilla & { id: string })[] = []

    for (const [claveLeccion, deseados] of ejerciciosDeseados) {
      const idLeccion = idPorLeccion.get(claveLeccion)

      if (!idLeccion) {
        continue
      }

      const vistos = new Set<number>()
      ordenesDeseados.set(idLeccion, vistos)

      for (const ejercicio of deseados) {
        vistos.add(ejercicio.orden)
        const valores = { lessonId: idLeccion, ...ejercicio }
        const claveOrden = `${idLeccion}|${ejercicio.orden}`
        const existente = idPorOrden.get(claveOrden)

        if (!existente) {
          paraInsertar.push(valores)
          continue
        }

        const huellaDeseada = `${idLeccion}|${ejercicio.cefrLevel}|${ejercicio.tipo}|${String(ejercicio.formality)}|${ejercicio.difficulty}|${ejercicio.orden}|${cadenaEstable(ejercicio.payload)}`

        if (huellaPorOrden.get(claveOrden) !== huellaDeseada) {
          paraActualizar.push({ id: existente, ...valores })
        }
      }
    }

    if (paraInsertar.length > 0) {
      await tx.insert(exercises).values(paraInsertar)
    }

    // Las actualizaciones se agrupan en lotes con un upsert por id. Antes se
    // hacia un update por ejercicio, lo que multiplicaba la latencia de red.
    const TAMANO_LOTE_EJERCICIOS = 200

    for (
      let inicioLote = 0;
      inicioLote < paraActualizar.length;
      inicioLote += TAMANO_LOTE_EJERCICIOS
    ) {
      const lote = paraActualizar.slice(inicioLote, inicioLote + TAMANO_LOTE_EJERCICIOS)

      await tx
        .insert(exercises)
        .values(lote)
        .onConflictDoUpdate({
          target: exercises.id,
          set: {
            lessonId: sql`excluded.lesson_id`,
            cefrLevel: sql`excluded.cefr_level`,
            tipo: sql`excluded.tipo`,
            formality: sql`excluded.formality`,
            difficulty: sql`excluded.difficulty`,
            orden: sql`excluded.orden`,
            payload: sql`excluded.payload`,
            updatedAt: new Date(),
          },
        })
    }

    // Como antes, solo se borran ejercicios sobrantes de lecciones presentes en
    // el seed; las lecciones ausentes del JSON no se tocan.
    const sobrantes = existentes
      .filter((fila) => {
        const vistos = ordenesDeseados.get(fila.lessonId)

        return vistos !== undefined && !vistos.has(fila.orden)
      })
      .map((fila) => fila.id)

    if (sobrantes.length > 0) {
      await tx.delete(exercises).where(inArray(exercises.id, sobrantes))
    }

    const enlacesExistentes =
      idsLecciones.length > 0
        ? await tx
            .select({
              lessonId: lessonGrammar.lessonId,
              grammarRuleId: lessonGrammar.grammarRuleId,
            })
            .from(lessonGrammar)
            .where(inArray(lessonGrammar.lessonId, idsLecciones))
        : []

    const deseadosPorLeccion = new Map<string, string | null>()
    for (const [claveLeccion, idRegla] of reglaPorLeccion) {
      const idLeccion = idPorLeccion.get(claveLeccion)

      if (idLeccion) {
        deseadosPorLeccion.set(idLeccion, idRegla)
      }
    }

    const existentesPorLeccion = new Map<string, Set<string>>()
    for (const enlace of enlacesExistentes) {
      const reglasLeccion = existentesPorLeccion.get(enlace.lessonId) ?? new Set<string>()
      reglasLeccion.add(enlace.grammarRuleId)
      existentesPorLeccion.set(enlace.lessonId, reglasLeccion)
    }

    const enlacesParaInsertar: { lessonId: string; grammarRuleId: string }[] = []

    for (const [idLeccion, idRegla] of deseadosPorLeccion) {
      const actuales = existentesPorLeccion.get(idLeccion) ?? new Set<string>()

      if (idRegla === null) {
        if (actuales.size > 0) {
          await tx.delete(lessonGrammar).where(eq(lessonGrammar.lessonId, idLeccion))
        }
        continue
      }

      const obsoletos = [...actuales].filter((actual) => actual !== idRegla)

      if (obsoletos.length > 0) {
        await tx
          .delete(lessonGrammar)
          .where(
            and(
              eq(lessonGrammar.lessonId, idLeccion),
              inArray(lessonGrammar.grammarRuleId, obsoletos),
            ),
          )
      }

      if (!actuales.has(idRegla)) {
        enlacesParaInsertar.push({ lessonId: idLeccion, grammarRuleId: idRegla })
      }
    }

    if (enlacesParaInsertar.length > 0) {
      await tx.insert(lessonGrammar).values(enlacesParaInsertar).onConflictDoNothing()
    }
  })

  const segundos = ((Date.now() - inicio) / 1000).toFixed(1)
  console.log(
    `Contenido sembrado: ${cursos.length} curso(s), ${reglas.length} regla(s) y ${archivosLecciones.length} archivo(s) de lecciones en ${segundos} s`,
  )
}
