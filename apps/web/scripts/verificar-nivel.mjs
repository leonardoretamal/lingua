// Verificación del nivel por XP ilimitado (issue #35) sin dependencias nuevas.
// Se ejecuta con la eliminación de tipos de Node:
//
//   pnpm --filter @lingua/web test:nivel

import { UMBRALES_NIVEL, calcularNivel } from '../../../packages/config/src/progreso.ts'

let fallos = 0

function comprobar(condicion, mensaje) {
  if (!condicion) {
    fallos += 1
    console.log(`FALLA: ${mensaje}`)
  } else {
    console.log(`OK    ${mensaje}`)
  }
}

// 1. La tabla de los niveles 1 a 16 queda intacta.
comprobar(
  JSON.stringify(UMBRALES_NIVEL) ===
    JSON.stringify([
      0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200, 4000, 5000, 6200, 7600, 9200, 11000,
    ]),
  'los umbrales de los niveles 1 a 16 no cambiaron',
)

const tramos = [100, 150, 200, 250, 300, 400, 500, 600, 700, 800, 1000, 1200, 1400, 1600, 1800]

for (let nivel = 1; nivel <= 16; nivel += 1) {
  const base = UMBRALES_NIVEL[nivel - 1]
  const resultado = calcularNivel(base)

  comprobar(resultado.nivel === nivel, `con ${base} XP el nivel es ${nivel}`)
  comprobar(resultado.xpEnNivel === 0, `con ${base} XP el avance en el nivel es 0`)
  comprobar(resultado.progreso === 0, `con ${base} XP el progreso es 0`)

  if (nivel <= 15) {
    comprobar(
      resultado.xpDelNivel === tramos[nivel - 1],
      `el tramo del nivel ${nivel} es ${tramos[nivel - 1]} XP`,
    )
  }
}

comprobar(calcularNivel(0).nivel === 1, 'con 0 XP el nivel es 1')
comprobar(calcularNivel(99).nivel === 1, 'con 99 XP el nivel sigue en 1')
comprobar(calcularNivel(100).nivel === 2, 'con 100 XP se sube al nivel 2')
comprobar(calcularNivel(10999).nivel === 15, 'con 10999 XP el nivel sigue en 15')

const casi16 = calcularNivel(10999)

comprobar(casi16.xpDelNivel === 1800, 'el tramo del nivel 15 sigue en 1800 XP')
comprobar(
  casi16.xpEnNivel === 1799 && Math.abs(casi16.progreso - 1799 / 1800) < 1e-9,
  'el progreso del nivel 15 llega casi a 1 sin pasarse',
)

// 2. Del nivel 16 en adelante cada tramo pide 200 XP mas que el anterior
// (1800, 2000, 2200, ...): el nivel 16 abarca de 11000 a 13000.
comprobar(calcularNivel(11000).nivel === 16, 'con 11000 XP se sube al nivel 16')
comprobar(calcularNivel(12999).nivel === 16, 'con 12999 XP el nivel sigue en 16')
comprobar(calcularNivel(11000).xpDelNivel === 2000, 'el tramo del nivel 16 es 2000 XP')

const tramosFormula = [2200, 2400, 2600, 2800]
let base = 13000

for (let i = 0; i < tramosFormula.length; i += 1) {
  const nivel = 17 + i
  const resultado = calcularNivel(base)

  comprobar(resultado.nivel === nivel, `con ${base} XP el nivel es ${nivel}`)
  comprobar(
    resultado.xpDelNivel === tramosFormula[i],
    `el tramo del nivel ${nivel} es ${tramosFormula[i]} XP`,
  )

  const medio = calcularNivel(base + (tramosFormula[i] ?? 0) / 2)

  comprobar(
    medio.nivel === nivel && medio.progreso === 0.5,
    `a mitad del nivel ${nivel} el progreso es 0.5`,
  )

  base += tramosFormula[i] ?? 0
}

comprobar(calcularNivel(12999).nivel === 16, 'con 12999 XP el nivel sigue en 16 (repite)')
comprobar(calcularNivel(13000).nivel === 17, 'con 13000 XP se sube al nivel 17')
comprobar(calcularNivel(15200).nivel === 18, 'con 15200 XP se sube al nivel 18')

// 3. El progreso siempre queda acotado entre 0 y 1.
for (const xp of [0, 1, 99, 100, 5678, 10999, 11000, 13000, 45678, 250000, 1000000]) {
  const resultado = calcularNivel(xp)

  comprobar(
    resultado.progreso >= 0 && resultado.progreso < 1,
    `con ${xp} XP el progreso queda entre 0 y 1`,
  )
  comprobar(
    resultado.xpEnNivel >= 0 && resultado.xpEnNivel < resultado.xpDelNivel,
    `con ${xp} XP el avance cabe dentro del tramo`,
  )
  comprobar(resultado.xpDelNivel > 0, `con ${xp} XP el tramo nunca es 0`)
}

// 4. Con XP muy grande se sigue subiendo sin techo.
const grande = calcularNivel(1000000)

comprobar(grande.nivel > 16, `con 1000000 XP el nivel pasa de 16 (va en ${grande.nivel})`)
comprobar(
  grande.progreso >= 0 && grande.progreso < 1 && grande.xpDelNivel > 0,
  'con 1000000 XP la barra del nivel en curso funciona igual',
)

if (fallos > 0) {
  console.log(`${fallos} comprobaciones fallaron`)
  process.exit(1)
}

console.log('Nivel: todas las comprobaciones pasaron')
