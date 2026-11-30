import { obtenerLeccionPorSlug } from './lecciones'

export { dividirFraseEnFragmentos } from './audio-fragmentos'

export interface FraseAudio {
  coreano: string
  romanizacion?: string
  traduccion: string
}

export interface AudioLeccion {
  titulo: string
  frases: FraseAudio[]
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
