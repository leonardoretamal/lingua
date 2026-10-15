import type { ContextoLlamada, NivelCEFR, TemaPasadoLlamada } from '@lingua/types'

import { obtenerMapaNiveles, type NivelMapa } from './panel'

const MAX_GRUPOS_PASADOS = 12
const MAX_TEMAS_POR_GRUPO = 5

// Construye el contexto que la IA del modo llamada necesita: en que curso,
// unidad y leccion va la persona, con los temas vistos en esa unidad y lo ya
// pasado en unidades y niveles anteriores. La conversacion solo trata la
// leccion, la unidad y el nivel en curso y lo anterior ya visto, nunca
// contenido futuro: el pasado se arma segun donde esta la persona.
export async function obtenerContextoLlamada(usuarioId: string): Promise<ContextoLlamada | null> {
  const { nivelActual, niveles } = await obtenerMapaNiveles(usuarioId)
  const nivel = nivelActual ?? niveles.find((candidato) => !candidato.esFuturo) ?? null

  if (!nivel || nivel.unidades.length === 0) {
    return null
  }

  // La llamada libre no se ofrece en A0 Introducción: aún no se forman frases
  // y la conversación no puede continuar de forma coherente. La página muestra
  // el estado vacío en este caso.
  if (nivel.nivelCefr === 'A0') {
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

  const temasPasados = recolectarPasado(niveles, nivel.nivelCefr, unidad.orden)

  const contexto: ContextoLlamada = {
    cursoTitulo: nivel.titulo,
    nivelCefr: nivel.nivelCefr,
    unidadTitulo: unidad.titulo,
    leccionTitulo: leccionActual.titulo,
    temas,
  }

  if (temasPasados.length > 0) {
    contexto.temasPasados = temasPasados
  }

  return contexto
}

// Junta lo ya pasado antes de la posicion actual: las unidades de los niveles
// anteriores y las unidades anteriores del nivel en curso. Solo entran
// lecciones completadas, asi que el pasado refleja lo que la persona ya vio y
// nunca lo que viene despues.
function recolectarPasado(
  niveles: NivelMapa[],
  nivelActual: NivelCEFR,
  ordenUnidadActual: number,
): TemaPasadoLlamada[] {
  const grupos: TemaPasadoLlamada[] = []
  const indiceActual = niveles.findIndex((nivel) => nivel.nivelCefr === nivelActual)

  for (let indice = 0; indice < niveles.length; indice += 1) {
    const nivel = niveles[indice]

    if (!nivel || nivel.esFuturo) {
      continue
    }

    const esAnterior = indiceActual === -1 ? true : indice < indiceActual

    for (const unidad of nivel.unidades) {
      if (!esAnterior && (indice !== indiceActual || unidad.orden >= ordenUnidadActual)) {
        continue
      }

      const vistos = unidad.lecciones
        .filter((leccion) => leccion.estado === 'completada')
        .map((leccion) => leccion.titulo)
        .slice(0, MAX_TEMAS_POR_GRUPO)

      if (vistos.length === 0) {
        continue
      }

      grupos.push({
        nivelCefr: nivel.nivelCefr,
        unidadTitulo: unidad.titulo,
        temas: vistos,
      })

      if (grupos.length >= MAX_GRUPOS_PASADOS) {
        return grupos
      }
    }
  }

  return grupos
}
