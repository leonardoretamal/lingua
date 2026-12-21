import { UMBRAL_APROBACION_LECCION, UMBRAL_APROBACION_PRUEBA_NIVEL } from '@lingua/config'
import type { TipoEjercicio } from '@lingua/types'

// El umbral vive en @lingua/config para que la UI, la API y las pruebas usen
// exactamente el mismo numero. Se reexporta aqui por compatibilidad.
export { UMBRAL_APROBACION_LECCION, UMBRAL_APROBACION_PRUEBA_NIVEL }

// Como confia el servidor en cada tipo de ejercicio: los locales y los de voz
// se recomputan desde el valor enviado con los mismos correctores que el
// navegador, y sin valor valido el puntaje es 0; los de IA conservan el
// puntaje informado porque no se pueden recomputar aqui.
export type ClaseEjercicioServidor = 'local' | 'voz' | 'ia'

export function claseEjercicioServidor(tipo: TipoEjercicio): ClaseEjercicioServidor {
  switch (tipo) {
    case 'presentacion':
    case 'escuchar-elegir':
    case 'leer-elegir':
    case 'ordenar-palabras':
    case 'emparejar':
    case 'lectura':
    case 'gramatica':
    case 'highlighter':
    case 'true-false':
    case 'test-mixto':
      return 'local'
    case 'pronunciar':
    case 'dictado':
      return 'voz'
    default:
      return 'ia'
  }
}

// El modo leccion solo cierra lecciones que se resuelven por ejercicios. Las
// lecciones de chat y de llamada se cierran con su modo propio y su veredicto
// de la IA, asi que por modo leccion se rechazan.
export function puedeCerrarPorModoLeccion(tipoLeccion: string): boolean {
  return tipoLeccion !== 'chat' && tipoLeccion !== 'llamada'
}

// El conjunto enviado debe ser exactamente el de la leccion: sin faltantes,
// sin sobrantes y sin duplicados. Asi un unico resultado de presentacion no
// puede marcar completa una leccion de varios ejercicios.
export function validarConjuntoCompleto(idsLeccion: string[], idsEnviados: string[]): boolean {
  if (idsLeccion.length === 0) {
    return false
  }

  if (idsEnviados.length !== idsLeccion.length) {
    return false
  }

  const esperados = new Set(idsLeccion)
  const vistos = new Set<string>()

  for (const id of idsEnviados) {
    if (!esperados.has(id) || vistos.has(id)) {
      return false
    }

    vistos.add(id)
  }

  return true
}

// Solo los ejercicios de pronunciacion se pueden saltar desde el cliente.
export function esEjercicioOmitible(tipo: string): boolean {
  return tipo === 'pronunciar'
}

// Las pruebas de nivel y de unidad evaluan la leccion completa; el repaso y la
// revision tampoco aceptan saltos.
export function permiteOmitidosEnLeccion(tipoLeccion: string): boolean {
  return tipoLeccion !== 'prueba-nivel' && tipoLeccion !== 'prueba-unidad'
}

// El conjunto debe cubrir exactamente los ejercicios de la leccion: responder
// y omitir son excluyentes, no hay repetidos y solo se puede omitir un
// ejercicio de tipo pronunciar. Al menos uno debe quedar respondido.
export function validarConjuntoConOmitidos(
  ejercicios: { id: string; tipo: string }[],
  idsRespondidos: string[],
  idsOmitidos: string[],
): boolean {
  if (ejercicios.length === 0 || idsRespondidos.length === 0) {
    return false
  }

  const tipoPorId = new Map<string, string>()

  for (const ejercicio of ejercicios) {
    if (tipoPorId.has(ejercicio.id)) {
      return false
    }

    tipoPorId.set(ejercicio.id, ejercicio.tipo)
  }

  const respondidos = new Set<string>()

  for (const id of idsRespondidos) {
    if (!tipoPorId.has(id) || respondidos.has(id)) {
      return false
    }

    respondidos.add(id)
  }

  const omitidos = new Set<string>()

  for (const id of idsOmitidos) {
    const tipo = tipoPorId.get(id)

    if (tipo === undefined || omitidos.has(id) || respondidos.has(id)) {
      return false
    }

    if (!esEjercicioOmitible(tipo)) {
      return false
    }

    omitidos.add(id)
  }

  return respondidos.size + omitidos.size === tipoPorId.size
}

// La presentacion es informativa (no se responde ni se aprueba) y el cliente
// nunca la envia. Se excluye del conjunto exigido y del puntaje para que la
// validacion de "conjunto completo" no la reclame.
export function ejerciciosCalificables<T extends { tipo: string }>(ejercicios: T[]): T[] {
  return ejercicios.filter((ejercicio) => ejercicio.tipo !== 'presentacion')
}

// Tanto la prueba de nivel como las lecciones regulares exigen 80 o mas de
// promedio. Las lecciones de chat y de llamada usan su umbral de 70 en su
// propio modo.
export function pruebaNivelAprobada(tipoLeccion: string, promedio: number): boolean {
  if (tipoLeccion === 'prueba-nivel' || tipoLeccion === 'prueba-unidad') {
    return promedio >= UMBRAL_APROBACION_PRUEBA_NIVEL
  }

  return promedio >= UMBRAL_APROBACION_LECCION
}

export interface LeccionOrdenada {
  id: string
  unidadOrden: number
  leccionOrden: number
  esPrueba: boolean
}

// Orden intra-nivel: por unidad y leccion, con la prueba de nivel siempre al
// final, igual que la muestra el panel. Asi la prueba exige todas las
// normales aunque su orden numerico la ponga antes.
export function ordenarParaCandado(lecciones: LeccionOrdenada[]): LeccionOrdenada[] {
  return [...lecciones].sort((primera, segunda) => {
    if (primera.esPrueba !== segunda.esPrueba) {
      return primera.esPrueba ? 1 : -1
    }

    if (primera.unidadOrden !== segunda.unidadOrden) {
      return primera.unidadOrden - segunda.unidadOrden
    }

    return primera.leccionOrden - segunda.leccionOrden
  })
}

// Devuelve las predecesoras sin completar antes del objetivo en el orden
// intra-nivel. Vacio significa desbloqueada; con elementos, bloqueada.
export function predecesorasPendientes(
  ordenadas: LeccionOrdenada[],
  completadas: Set<string>,
  objetivoId: string,
): string[] {
  const indice = ordenadas.findIndex((leccion) => leccion.id === objetivoId)

  if (indice === -1) {
    return [objetivoId]
  }

  return ordenadas
    .slice(0, indice)
    .filter((leccion) => !completadas.has(leccion.id))
    .map((leccion) => leccion.id)
}
