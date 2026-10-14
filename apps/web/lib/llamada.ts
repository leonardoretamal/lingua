import type { ContextoLlamada } from '@lingua/types'

import { obtenerMapaNiveles } from './panel'

// Construye el contexto que la IA del modo llamada necesita: en que curso,
// unidad y leccion va la persona, con los temas vistos en esa unidad para que
// la conversacion hable de lo actual o de lo anterior, nunca de lo futuro.
export async function obtenerContextoLlamada(usuarioId: string): Promise<ContextoLlamada | null> {
  const { nivelActual, niveles } = await obtenerMapaNiveles(usuarioId)
  const nivel = nivelActual ?? niveles.find((candidato) => !candidato.esFuturo) ?? null

  if (!nivel || nivel.unidades.length === 0) {
    return null
  }

  const unidad =
    nivel.unidades.find((candidata) =>
      candidata.lecciones.some((leccion) => leccion.estado === 'actual'),
    ) ??
    nivel.unidades.find((candidata) =>
      candidata.lecciones.some((leccion) => leccion.estado !== 'completada'),
    ) ??
    nivel.unidades[0]

  if (!unidad) {
    return null
  }

  const leccionActual =
    unidad.lecciones.find((leccion) => leccion.estado === 'actual') ??
    unidad.lecciones.find((leccion) => leccion.estado !== 'completada') ??
    unidad.lecciones[0]

  if (!leccionActual) {
    return null
  }

  const vistas = unidad.lecciones.filter(
    (leccion) => leccion.estado === 'completada' || leccion.estado === 'actual',
  )
  const base = vistas.length > 0 ? vistas : unidad.lecciones.slice(0, 5)
  const temas = base.slice(-5).map((leccion) => leccion.titulo)

  return {
    cursoTitulo: nivel.titulo,
    nivelCefr: nivel.nivelCefr,
    unidadTitulo: unidad.titulo,
    leccionTitulo: leccionActual.titulo,
    temas,
  }
}
