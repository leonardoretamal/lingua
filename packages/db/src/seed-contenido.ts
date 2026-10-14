import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { and, eq, inArray, ne } from 'drizzle-orm'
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

function archivosJsonDeNiveles(directorio: URL): URL[] {
  return subdirectorios(directorio).flatMap((nivel) => archivosJson(nivel))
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

export async function sembrarContenido(baseDeDatos: BaseDeDatos) {
  const reglas = archivosJsonDeNiveles(new URL('../seeds/gramatica', import.meta.url)).map((ruta) =>
    leerJson(ruta, esquemaReglaContenido),
  )

  for (const regla of reglas) {
    await baseDeDatos
      .insert(grammarRules)
      .values({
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
      })
      .onConflictDoUpdate({
        target: grammarRules.slug,
        set: {
          cefrLevel: regla.cefrLevel,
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
          deletedAt: null,
        },
      })
  }

  const filasReglas = await baseDeDatos
    .select({ id: grammarRules.id, slug: grammarRules.slug })
    .from(grammarRules)
  const idPorRegla = new Map(filasReglas.map((fila) => [fila.slug, fila.id]))

  const cursos = archivosJson(new URL('../seeds/cursos', import.meta.url)).map((ruta) =>
    leerJson(ruta, esquemaCursoContenido),
  )

  for (const curso of cursos) {
    const [filaCurso] = await baseDeDatos
      .insert(courses)
      .values({
        sourceLanguage: curso.sourceLanguage,
        targetLanguage: curso.targetLanguage,
        targetLevel: curso.targetLevel,
        slug: curso.slug,
        title: curso.titulo,
        description: curso.descripcion ?? null,
        isActive: true,
      })
      .onConflictDoUpdate({
        target: courses.slug,
        set: {
          sourceLanguage: curso.sourceLanguage,
          targetLanguage: curso.targetLanguage,
          targetLevel: curso.targetLevel,
          title: curso.titulo,
          description: curso.descripcion ?? null,
          isActive: true,
        },
      })
      .returning()

    if (!filaCurso) {
      throw new Error(`No se pudo sembrar el curso ${curso.slug}`)
    }

    for (const unidad of curso.unidades) {
      await baseDeDatos
        .insert(units)
        .values({
          courseId: filaCurso.id,
          cefrLevel: unidad.cefrLevel,
          topikLevel: unidad.topikLevel,
          orden: unidad.orden,
          titulo: unidad.titulo,
          slug: unidad.slug,
          descripcion: unidad.descripcion ?? null,
        })
        .onConflictDoUpdate({
          target: [units.courseId, units.slug],
          set: {
            cefrLevel: unidad.cefrLevel,
            topikLevel: unidad.topikLevel,
            orden: unidad.orden,
            titulo: unidad.titulo,
            descripcion: unidad.descripcion ?? null,
          },
        })
    }
  }

  const archivosLecciones = archivosJsonDeNiveles(new URL('../seeds/lecciones', import.meta.url))

  for (const ruta of archivosLecciones) {
    const archivo = leerJson(ruta, esquemaLeccionesContenido)

    const [filaCurso] = await baseDeDatos
      .select({ id: courses.id })
      .from(courses)
      .where(eq(courses.slug, archivo.cursoSlug))
      .limit(1)

    if (!filaCurso) {
      throw new Error(`No existe el curso ${archivo.cursoSlug}`)
    }

    const [filaUnidad] = await baseDeDatos
      .select({ id: units.id, cefrLevel: units.cefrLevel })
      .from(units)
      .where(and(eq(units.courseId, filaCurso.id), eq(units.slug, archivo.unidadSlug)))
      .limit(1)

    if (!filaUnidad) {
      throw new Error(`No existe la unidad ${archivo.unidadSlug} en ${archivo.cursoSlug}`)
    }

    for (const leccion of archivo.lecciones) {
      const [filaLeccion] = await baseDeDatos
        .insert(lessons)
        .values({
          unitId: filaUnidad.id,
          cefrLevel: filaUnidad.cefrLevel,
          difficulty: leccion.dificultad,
          orden: leccion.orden,
          tipo: leccion.tipo,
          titulo: leccion.titulo,
          slug: leccion.slug,
        })
        .onConflictDoUpdate({
          target: [lessons.unitId, lessons.slug],
          set: {
            cefrLevel: filaUnidad.cefrLevel,
            difficulty: leccion.dificultad,
            orden: leccion.orden,
            tipo: leccion.tipo,
            titulo: leccion.titulo,
            deletedAt: null,
          },
        })
        .returning()

      if (!filaLeccion) {
        throw new Error(`No se pudo sembrar la lección ${leccion.slug}`)
      }

      const existentes = await baseDeDatos
        .select({ id: exercises.id, orden: exercises.orden })
        .from(exercises)
        .where(eq(exercises.lessonId, filaLeccion.id))
      const idPorOrden = new Map(existentes.map((fila) => [fila.orden, fila.id]))
      const ordenesNuevos = new Set(leccion.ejercicios.map((ejercicio) => ejercicio.orden))

      for (const ejercicio of leccion.ejercicios) {
        const formality = ejercicio.formality ?? formalityDesdePayload(ejercicio.payload) ?? null
        const valores = {
          lessonId: filaLeccion.id,
          cefrLevel: filaUnidad.cefrLevel,
          tipo: ejercicio.tipo,
          formality,
          difficulty: ejercicio.difficulty ?? leccion.dificultad,
          orden: ejercicio.orden,
          payload: { ...ejercicio.payload },
        }
        const existente = idPorOrden.get(ejercicio.orden)

        if (existente) {
          await baseDeDatos.update(exercises).set(valores).where(eq(exercises.id, existente))
        } else {
          await baseDeDatos.insert(exercises).values(valores)
        }
      }

      const sobrantes = existentes
        .filter((fila) => !ordenesNuevos.has(fila.orden))
        .map((fila) => fila.id)

      if (sobrantes.length > 0) {
        await baseDeDatos.delete(exercises).where(inArray(exercises.id, sobrantes))
      }

      // Las lecciones de chat y de llamada no enlazan regla: se limpia cualquier
      // asociacion previa y se deja la leccion sin gramatica.
      if (!leccion.reglaSlug) {
        await baseDeDatos.delete(lessonGrammar).where(eq(lessonGrammar.lessonId, filaLeccion.id))
        continue
      }

      const idRegla = idPorRegla.get(leccion.reglaSlug)

      if (!idRegla) {
        throw new Error(`No existe la regla ${leccion.reglaSlug} para la lección ${leccion.slug}`)
      }

      await baseDeDatos
        .delete(lessonGrammar)
        .where(
          and(eq(lessonGrammar.lessonId, filaLeccion.id), ne(lessonGrammar.grammarRuleId, idRegla)),
        )
      await baseDeDatos
        .insert(lessonGrammar)
        .values({ lessonId: filaLeccion.id, grammarRuleId: idRegla })
        .onConflictDoNothing()
    }
  }

  console.log(
    `Contenido sembrado: ${cursos.length} curso(s), ${reglas.length} regla(s) y ${archivosLecciones.length} archivo(s) de lecciones`,
  )
}
