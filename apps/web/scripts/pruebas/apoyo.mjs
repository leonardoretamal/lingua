// Utilidades compartidas por las suites de pruebas/unitario y pruebas/integracion.
//
//   pnpm --filter @lingua/web test:unitario
//   pnpm --filter @lingua/web test:integracion
//
// Las suites corren con la eliminación de tipos de Node y el gancho de
// resolución, igual que los scripts verificar-*.mjs. Un fallo deja
// process.exitCode distinto de cero para que el gancho de pre-push rompa.

import { isDeepStrictEqual } from 'node:util'

let fallos = 0

export function describir(titulo) {
  console.log(`\n${titulo}`)
}

export function comprobar(condicion, mensaje) {
  if (condicion) {
    console.log(`OK    ${mensaje}`)
    return
  }

  fallos += 1
  console.log(`FALLA: ${mensaje}`)
}

export function comprobarIgual(obtenido, esperado, mensaje) {
  if (isDeepStrictEqual(obtenido, esperado)) {
    console.log(`OK    ${mensaje}`)
    return
  }

  fallos += 1
  console.log(`FALLA: ${mensaje}`)
  console.log(`       se esperaba: ${formatear(esperado)}`)
  console.log(`       se obtuvo:   ${formatear(obtenido)}`)
}

export function comprobarLanza(funcion, mensaje, verificar) {
  try {
    funcion()
  } catch (error) {
    if (verificar && !verificar(error)) {
      fallos += 1
      console.log(`FALLA: ${mensaje}`)
      console.log(
        `       el error no coincide: ${error instanceof Error ? error.message : String(error)}`,
      )
      return
    }

    console.log(`OK    ${mensaje}`)
    return
  }

  fallos += 1
  console.log(`FALLA: ${mensaje}`)
  console.log('       no lanzó ningún error')
}

export function resumir(nombre) {
  if (fallos > 0) {
    console.log(`\n${nombre}: ${fallos} comprobaciones fallaron`)
    process.exitCode = 1
    return
  }

  console.log(`\n${nombre}: todas las comprobaciones pasaron`)
}

function formatear(valor) {
  if (typeof valor === 'string') {
    return JSON.stringify(valor)
  }

  if (Array.isArray(valor)) {
    return `[${valor.map((elemento) => formatear(elemento)).join(', ')}]`
  }

  if (valor && typeof valor === 'object') {
    return `{ ${Object.entries(valor)
      .map(([clave, elemento]) => `${clave}: ${formatear(elemento)}`)
      .join(', ')} }`
  }

  return String(valor)
}
