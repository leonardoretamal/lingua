import { obtenerLeccionPorSlug } from './lecciones'

export interface FraseAudio {
  coreano: string
  romanizacion?: string
  traduccion: string
}

export interface AudioLeccion {
  titulo: string
  frases: FraseAudio[]
}

const LIMITE_FRAGMENTO = 80

// Chrome corta las locuciones de mas de 15 s sin disparar `end`, y en coreano
// eso ocurre alrededor de 200 letras. Hablar por fragmentos cortos evita el
// corte sin cambiar el progreso, que sigue midiendose por frase.
export function dividirFraseEnFragmentos(texto: string, limite = LIMITE_FRAGMENTO): string[] {
  const limpio = texto.replace(/\s+/g, ' ').trim()

  if (!limpio) {
    return []
  }

  const piezas = limpio
    .split(/(?<=[.!?。！？;；])\s*/u)
    .map((pieza) => pieza.trim())
    .filter((pieza) => pieza.length > 0)

  const fragmentos: string[] = []

  for (const pieza of piezas) {
    if (pieza.length <= limite) {
      fragmentos.push(pieza)
      continue
    }

    let actual = ''

    for (const palabra of pieza.split(' ')) {
      const candidato = actual ? `${actual} ${palabra}` : palabra

      if (actual && candidato.length > limite) {
        fragmentos.push(actual)
        actual = palabra
        continue
      }

      actual = candidato
    }

    if (actual) {
      fragmentos.push(actual)
    }
  }

  return fragmentos
}

export async function obtenerFrasesDeLeccion(slug: string): Promise<AudioLeccion | null> {
  const leccion = await obtenerLeccionPorSlug(slug)

  if (!leccion) {
    return null
  }

  const frases: FraseAudio[] = []
  const vistos = new Set<string>()

  function agregar(frase: FraseAudio) {
    const clave = frase.coreano.trim()

    if (!clave || vistos.has(clave)) {
      return
    }

    vistos.add(clave)
    frases.push(frase)
  }

  for (const ejercicio of leccion.ejercicios) {
    switch (ejercicio.tipo) {
      case 'presentacion':
      case 'pronunciar':
      case 'dictado':
        agregar({
          coreano: ejercicio.payload.coreano,
          romanizacion: ejercicio.payload.romanizacion,
          traduccion: ejercicio.payload.traduccion,
        })
        break
      case 'escuchar-elegir':
        agregar({
          coreano: ejercicio.payload.coreano,
          romanizacion: ejercicio.payload.romanizacion,
          traduccion: ejercicio.payload.opciones[ejercicio.payload.indiceCorrecto] ?? '',
        })
        break
      case 'emparejar':
        for (const par of ejercicio.payload.pares) {
          agregar({
            // En modo audio el texto pronunciable vive en `audio` (por ejemplo 아
            // para la letra ㅏ); si no está, se conserva el coreano original.
            coreano: par.audio ?? par.coreano,
            romanizacion: par.romanizacion,
            traduccion: par.espanol,
          })
        }
        break
      case 'lectura':
        agregar({
          coreano: ejercicio.payload.texto,
          traduccion: ejercicio.payload.traduccion ?? 'Texto de lectura',
        })
        break
      case 'highlighter':
        agregar({
          coreano: ejercicio.payload.texto,
          traduccion: ejercicio.payload.traduccion,
        })
        break
      case 'gramatica':
        for (const ejemplo of ejercicio.payload.ensenanza.ejemplos) {
          agregar({
            coreano: ejemplo.coreano,
            romanizacion: ejemplo.romanizacion,
            traduccion: ejemplo.traduccion,
          })
        }
        break
      case 'llamada':
        agregar({
          coreano: ejercicio.payload.apertura.coreano,
          romanizacion: ejercicio.payload.apertura.romanizacion,
          traduccion: ejercicio.payload.apertura.traduccion,
        })
        break
    }
  }

  for (const ejemplo of leccion.regla?.ejemplos ?? []) {
    agregar({
      coreano: ejemplo.coreano,
      romanizacion: ejemplo.romanizacion,
      traduccion: ejemplo.traduccion,
    })
  }

  return { titulo: leccion.titulo, frases }
}
