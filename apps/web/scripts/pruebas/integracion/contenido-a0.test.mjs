// Invariantes de las reglas de A0 sobre los JSON reales de los seeds: el
// alfabeto ya se enlaza a una lección del curso, así que A0 no tiene reglas
// huérfanas. No usa base de datos, red ni reloj.

import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

const raiz = fileURLToPath(new URL('../../../../../', import.meta.url))
const semillasLecciones = join(raiz, 'packages/db/seeds/lecciones/a0')
const semillasGramatica = join(raiz, 'packages/db/seeds/gramatica/a0')

function archivosDeLecciones() {
  return readdirSync(semillasLecciones)
    .filter((archivo) => archivo.endsWith('.json'))
    .sort()
}

function reglasEnlazadas() {
  const enlaces = new Map()

  for (const archivo of archivosDeLecciones()) {
    const contenido = JSON.parse(readFileSync(join(semillasLecciones, archivo), 'utf8'))

    for (const leccion of contenido.lecciones) {
      if (!leccion.reglaSlug) {
        continue
      }

      const lista = enlaces.get(leccion.reglaSlug) ?? []
      lista.push(leccion.slug)
      enlaces.set(leccion.reglaSlug, lista)
    }
  }

  return enlaces
}

const reglas = new Map(
  readdirSync(semillasGramatica)
    .filter((archivo) => archivo.endsWith('.json'))
    .map((archivo) => {
      const regla = JSON.parse(readFileSync(join(semillasGramatica, archivo), 'utf8'))

      return [regla.slug, regla]
    }),
)

const enlaces = reglasEnlazadas()

describir('Reglas de A0')

comprobarIgual(reglas.size, 10, 'A0 tiene 10 reglas de gramática')
comprobar(
  [...reglas.values()].every((regla) => regla.cefrLevel === 'A0'),
  'todas las reglas de gramática de A0 declaran cefrLevel A0',
)

const huerfanas = [...reglas.keys()].filter((slug) => !enlaces.has(slug))

for (const slug of huerfanas) {
  console.log(`       regla sin lección: ${slug}`)
}

comprobar(huerfanas.length === 0, 'A0 no tiene reglas de gramática huérfanas')

describir('Alfabeto enlazado a la primera lección')

comprobar(
  reglas.get('sistema-hangul')?.orden === 0,
  'la regla sistema-hangul existe en A0 con orden 0',
)
comprobarIgual(
  enlaces.get('sistema-hangul'),
  ['a0-vocales-1-basicas'],
  'sistema-hangul se enlaza solo desde a0-vocales-1-basicas',
)
comprobarIgual(
  enlaces.get('vocales-hangul'),
  ['a0-vocales-2-verticales-horizontales', 'a0-vocales-3-leer-con-vocales'],
  'vocales-hangul sigue enlazada por las otras dos lecciones de vocales',
)
