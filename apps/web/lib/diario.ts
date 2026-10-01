import { XP_POR_DIARIO } from '@lingua/config'
import { courses, journalEntries, type BaseDeDatos } from '@lingua/db'
import type {
  MensajeAclaracion,
  MetadataProveedorIa,
  NivelCEFR,
  ResultadoDiarioIa,
} from '@lingua/types'
import { and, asc, count, desc, eq, gte, isNull, lt } from 'drizzle-orm'
import { Temporal } from 'temporal-polyfill'

import { obtenerBaseDeDatos } from './base-de-datos'
import type { EntradaDiario, RespuestaDiario } from './diario-esquemas'
import { ejecutarCascada } from './ia/cascada'
import { esquemaResultadoAclaracionIa, esquemaResultadoDiarioIa } from './ia/esquemas'
import { generarAclaracionDiario, generarCorreccionDiario } from './ia/generar'
import { otorgarPracticaEnTransaccion } from './progreso'

const ENTRADAS_POR_PAGINA = 10
const PREFIJO_INTENCION = 'Lo que quisiste decir: '

// La tabla journal_entries solo guarda un texto de feedback. Para no migrar la base,
// la traducción de la intención viaja como primer párrafo del feedback con este prefijo.
function componerFeedback(valor: ResultadoDiarioIa): string {
  const partes = [
    valor.traduccion ? `${PREFIJO_INTENCION}${valor.traduccion}` : null,
    valor.feedback,
    valor.sugerencia ?? null,
  ]

  return partes.filter((parte): parte is string => Boolean(parte)).join('\n\n')
}

function interpretarFeedback(feedback: string | null): {
  retroalimentacion: string | null
  traduccion: string | null
} {
  if (!feedback) {
    return { retroalimentacion: null, traduccion: null }
  }

  const [primera, ...resto] = feedback.split('\n\n')

  if (!primera || !primera.startsWith(PREFIJO_INTENCION)) {
    return { retroalimentacion: feedback, traduccion: null }
  }

  const traduccion = primera.slice(PREFIJO_INTENCION.length).trim()
  const retroalimentacion = resto.join('\n\n').trim()

  return {
    retroalimentacion: retroalimentacion.length > 0 ? retroalimentacion : null,
    traduccion: traduccion.length > 0 ? traduccion : null,
  }
}

function inicioDelDiaUtc(): Date {
  const inicio = Temporal.Now.instant().toZonedDateTimeISO('UTC').startOfDay().toInstant()
  return new Date(inicio.epochMilliseconds)
}

async function obtenerNivelCurso(baseDeDatos: BaseDeDatos): Promise<NivelCEFR> {
  const [curso] = await baseDeDatos
    .select({ nivel: courses.targetLevel })
    .from(courses)
    .where(eq(courses.isActive, true))
    .orderBy(asc(courses.targetLevel))
    .limit(1)

  return curso?.nivel ?? 'A1'
}

function entradaDesdeFila(fila: {
  id: string
  content: string
  correction: string | null
  feedback: string | null
  score: number | null
  clarifications: MensajeAclaracion[]
  createdAt: Date
}): EntradaDiario {
  const { retroalimentacion, traduccion } = interpretarFeedback(fila.feedback)

  return {
    id: fila.id,
    contenido: fila.content,
    correccion: fila.correction,
    retroalimentacion,
    traduccion,
    puntaje: fila.score,
    aclaraciones: fila.clarifications ?? [],
    creadoEn: fila.createdAt.toISOString(),
  }
}

export async function obtenerEntradaDeHoy(usuarioId: string): Promise<EntradaDiario | null> {
  const baseDeDatos = obtenerBaseDeDatos()
  const [fila] = await baseDeDatos
    .select()
    .from(journalEntries)
    .where(
      and(
        eq(journalEntries.userId, usuarioId),
        isNull(journalEntries.deletedAt),
        gte(journalEntries.createdAt, inicioDelDiaUtc()),
      ),
    )
    .orderBy(desc(journalEntries.createdAt))
    .limit(1)

  return fila ? entradaDesdeFila(fila) : null
}

export async function listarEntradasDiario(
  usuarioId: string,
  cursor: string | null,
): Promise<{ entradas: EntradaDiario[]; siguienteCursor: string | null }> {
  const baseDeDatos = obtenerBaseDeDatos()
  const condiciones = [eq(journalEntries.userId, usuarioId), isNull(journalEntries.deletedAt)]

  if (cursor) {
    condiciones.push(lt(journalEntries.createdAt, new Date(cursor)))
  }

  const filas = await baseDeDatos
    .select()
    .from(journalEntries)
    .where(and(...condiciones))
    .orderBy(desc(journalEntries.createdAt))
    .limit(ENTRADAS_POR_PAGINA + 1)

  const hayMas = filas.length > ENTRADAS_POR_PAGINA
  const visibles = hayMas ? filas.slice(0, ENTRADAS_POR_PAGINA) : filas
  const ultima = visibles[visibles.length - 1]

  return {
    entradas: visibles.map((fila) => entradaDesdeFila(fila)),
    siguienteCursor: hayMas && ultima ? ultima.createdAt.toISOString() : null,
  }
}

export async function crearEntradaDiario(
  usuarioId: string,
  texto: string,
): Promise<RespuestaDiario> {
  const baseDeDatos = obtenerBaseDeDatos()

  const existente = await obtenerEntradaDeHoy(usuarioId)

  if (existente) {
    return { entrada: existente, metadata: null, resumen: null, yaExistia: true }
  }

  const nivel = await obtenerNivelCurso(baseDeDatos)
  const { valor, metadata } = await ejecutarCascada({
    endpoint: '/api/journal',
    userId: usuarioId,
    entrada: { texto, nivel },
    resumen: { nivel, longitud: texto.length },
    validar: (valorBruto) => esquemaResultadoDiarioIa.parse(valorBruto),
    ejecutar: (modelo, signal) => generarCorreccionDiario(modelo, { texto, nivel }, signal),
  })

  const [contador] = await baseDeDatos
    .select({ total: count() })
    .from(journalEntries)
    .where(
      and(eq(journalEntries.userId, usuarioId), gte(journalEntries.createdAt, inicioDelDiaUtc())),
    )
  const otorgarXp = (contador?.total ?? 0) === 0

  return baseDeDatos.transaction(async (tx) => {
    const [insertada] = await tx
      .insert(journalEntries)
      .values({
        userId: usuarioId,
        content: texto,
        correction: valor.correction,
        feedback: componerFeedback(valor),
        score: valor.score,
      })
      .returning()

    if (!insertada) {
      throw new Error('No se pudo guardar la entrada del diario')
    }

    if (!otorgarXp) {
      return {
        entrada: entradaDesdeFila(insertada),
        metadata,
        resumen: null,
        yaExistia: false,
      }
    }

    const practica = await otorgarPracticaEnTransaccion(tx, usuarioId, XP_POR_DIARIO)

    return {
      entrada: entradaDesdeFila(insertada),
      metadata,
      resumen: {
        xpGanado: practica.xpGanado,
        xpTotal: practica.xpTotal,
        nivel: practica.nivel,
        racha: practica.racha,
        congeladaUsada: practica.congeladaUsada,
        tarjetasActualizadas: 0,
        logros: practica.logros,
      },
      yaExistia: false,
    }
  })
}

export interface RespuestaAclaracionDiario {
  respuesta: { correccion: string; explicacion: string }
  metadata: MetadataProveedorIa
  aclaraciones: MensajeAclaracion[]
}

export async function agregarAclaracionDiario(
  usuarioId: string,
  id: string,
  mensaje: string,
): Promise<RespuestaAclaracionDiario | null> {
  const baseDeDatos = obtenerBaseDeDatos()
  const [fila] = await baseDeDatos
    .select()
    .from(journalEntries)
    .where(
      and(
        eq(journalEntries.id, id),
        eq(journalEntries.userId, usuarioId),
        isNull(journalEntries.deletedAt),
      ),
    )
    .limit(1)

  if (!fila) {
    return null
  }

  const nivel = await obtenerNivelCurso(baseDeDatos)
  const historial = (fila.clarifications ?? []).map((item) => ({
    rol: item.rol,
    texto: item.texto,
  }))

  const { valor, metadata } = await ejecutarCascada({
    endpoint: '/api/journal/aclarar',
    userId: usuarioId,
    entrada: { id, mensaje, mensajes: historial.length },
    resumen: { longitud: mensaje.length, mensajes: historial.length },
    validar: (valorBruto) => esquemaResultadoAclaracionIa.parse(valorBruto),
    ejecutar: (modelo, signal) =>
      generarAclaracionDiario(
        modelo,
        {
          nivel,
          texto: fila.content,
          correccion: fila.correction,
          mensaje,
          historial,
        },
        signal,
      ),
  })

  const creadoEn = new Date().toISOString()
  const aclaraciones: MensajeAclaracion[] = [
    ...(fila.clarifications ?? []),
    { rol: 'usuario', texto: mensaje, creadoEn },
    { rol: 'asistente', texto: `${valor.correccion}\n\n${valor.explicacion}`, creadoEn },
  ]

  await baseDeDatos
    .update(journalEntries)
    .set({ clarifications: aclaraciones })
    .where(eq(journalEntries.id, id))

  return { respuesta: valor, metadata, aclaraciones }
}

export async function eliminarEntradaDiario(usuarioId: string, id: string): Promise<boolean> {
  const baseDeDatos = obtenerBaseDeDatos()
  const filas = await baseDeDatos
    .update(journalEntries)
    .set({ deletedAt: new Date() })
    .where(
      and(
        eq(journalEntries.id, id),
        eq(journalEntries.userId, usuarioId),
        isNull(journalEntries.deletedAt),
      ),
    )
    .returning({ id: journalEntries.id })

  return filas.length > 0
}
