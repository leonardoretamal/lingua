// Regla de desbloqueo por nivel sin dependencias nuevas: la misma que usa el
// mapa del panel y que valida apps/web/lib/progreso.ts antes de registrar.
// Se ejecuta con la eliminación de tipos de Node:
//
//   pnpm --filter @lingua/web test:niveles

import { nivelDesbloqueadoEnMapa } from '../lib/niveles-desbloqueo.ts'

const ORDEN = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2']

let fallos = 0

function comprobar(condicion, mensaje) {
  if (!condicion) {
    fallos += 1
    console.log(`FALLA: ${mensaje}`)
  } else {
    console.log(`OK    ${mensaje}`)
  }
}

function mapa(entradas) {
  return new Map(Object.entries(entradas))
}

const curso = (total, completadas) => ({ tieneCurso: true, total, completadas })
const sinCurso = { tieneCurso: false, total: 0, completadas: 0 }

// Usuario nuevo: el primer nivel está abierto y el resto no.
const nuevo = mapa({
  A0: curso(10, 0),
  A1: curso(10, 0),
  A2: curso(10, 0),
  B1: curso(10, 0),
  B2: curso(10, 0),
  C1: curso(10, 0),
  C2: curso(10, 0),
})

comprobar(nivelDesbloqueadoEnMapa(nuevo, ORDEN, 'A0') === true, 'A0 arranca desbloqueado')
comprobar(nivelDesbloqueadoEnMapa(nuevo, ORDEN, 'A1') === false, 'A1 arranca bloqueado')

// Nivel anterior completo abre el siguiente.
const a0Completo = mapa({ ...Object.fromEntries(nuevo), A0: curso(10, 10) })

comprobar(nivelDesbloqueadoEnMapa(a0Completo, ORDEN, 'A1') === true, 'A0 completo abre A1')
comprobar(nivelDesbloqueadoEnMapa(a0Completo, ORDEN, 'A2') === false, 'A1 incompleto frena A2')

// Empezar un nivel lo desbloquea aunque el anterior siga incompleto.
const a1Iniciado = mapa({ ...Object.fromEntries(nuevo), A1: curso(10, 3) })

comprobar(nivelDesbloqueadoEnMapa(a1Iniciado, ORDEN, 'A1') === true, 'A1 iniciado sigue abierto')

// La cadena se exige completa: A1 parcial frena A2 aunque A0 esté completo.
const cadena = mapa({ ...Object.fromEntries(a0Completo), A1: curso(10, 9) })

comprobar(nivelDesbloqueadoEnMapa(cadena, ORDEN, 'A2') === false, 'A1 parcial frena A2')

const cadenaCompleta = mapa({ ...Object.fromEntries(cadena), A1: curso(10, 10) })

comprobar(nivelDesbloqueadoEnMapa(cadenaCompleta, ORDEN, 'A2') === true, 'A1 completo abre A2')

// Un nivel sin curso se salta sin romper la cadena.
const sinB1 = mapa({ ...Object.fromEntries(cadenaCompleta), B1: sinCurso })

comprobar(nivelDesbloqueadoEnMapa(sinB1, ORDEN, 'B2') === false, 'A2 incompleto frena B2')
comprobar(
  nivelDesbloqueadoEnMapa(sinB1, ORDEN, 'B1') === false,
  'el nivel sin curso no se desbloquea',
)

const todoA2 = mapa({ ...Object.fromEntries(sinB1), A2: curso(10, 10) })

comprobar(
  nivelDesbloqueadoEnMapa(todoA2, ORDEN, 'B2') === true,
  'el nivel sin curso no frena la cadena',
)

// Un nivel sin lecciones no cuenta como completo ni como iniciado.
const vacio = mapa({ ...Object.fromEntries(nuevo), A0: curso(0, 0) })

comprobar(nivelDesbloqueadoEnMapa(vacio, ORDEN, 'A0') === true, 'A0 vacío sigue siendo el inicio')
comprobar(nivelDesbloqueadoEnMapa(vacio, ORDEN, 'A1') === false, 'el nivel vacío no abre A1')

comprobar(
  nivelDesbloqueadoEnMapa(nuevo, ORDEN, 'Z9') === false,
  'el nivel inexistente queda bloqueado',
)

if (fallos > 0) {
  console.log(`${fallos} comprobaciones fallaron`)
  process.exit(1)
}

console.log('Niveles: todas las comprobaciones pasaron')
