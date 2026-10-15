// Gancho de resolución para el arnés node --experimental-strip-types.
//
// El código de la app importa módulos relativos sin extensión (./barajado),
// que Node con eliminación de tipos no resuelve solo. Este gancho prueba con
// .ts y .tsx antes de rendirse. No toca el código fuente ni agrega
// dependencias: se carga con --import desde los scripts test:*.
//
//   node --experimental-strip-types --no-warnings \
//     --import ./scripts/registrar-resolucion.mjs scripts/verificar-x.mjs

import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export async function resolve(especificador, contexto, siguiente) {
  try {
    return await siguiente(especificador, contexto)
  } catch (errorOriginal) {
    const sinExtension = especificador.startsWith('.') && !/\.[a-zA-Z0-9]+$/.test(especificador)

    if (!sinExtension) {
      throw errorOriginal
    }

    const base = new URL(especificador, contexto.parentURL)

    for (const extension of ['.ts', '.tsx']) {
      const candidata = new URL(`${base.href}${extension}`)

      try {
        if (existsSync(fileURLToPath(candidata))) {
          return { url: candidata.href, shortCircuit: true }
        }
      } catch {
        // Sigue con la siguiente extensión.
      }
    }

    throw errorOriginal
  }
}
