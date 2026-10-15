// Cartas de emparejar sin dependencias nuevas: columnas por modo, barajado
// determinista por semilla y audio con respaldo al coreano.
// Se ejecuta con la eliminación de tipos de Node:
//
//   pnpm --filter @lingua/web test:emparejar

import { construirCartas, textoAudio } from '../lib/emparejar.ts'

let fallos = 0

function comprobar(condicion, mensaje) {
  if (!condicion) {
    fallos += 1
    console.log(`FALLA: ${mensaje}`)
  } else {
    console.log(`OK    ${mensaje}`)
  }
}

function paresDePrueba() {
  return [
    { id: 'p1', coreano: '사과', espanol: 'manzana', romanizacion: 'sagwa' },
    { id: 'p2', coreano: '물', espanol: 'agua', romanizacion: 'mul' },
    { id: 'p3', coreano: '학교', espanol: 'escuela', romanizacion: 'hakgyo' },
    { id: 'p4', coreano: '우유', espanol: 'leche', romanizacion: 'uyu' },
    { id: 'p5', coreano: '책', espanol: 'libro', romanizacion: 'chaek' },
  ]
}

comprobar(
  textoAudio({ id: 'x', coreano: '물', espanol: 'agua', audio: '물 천천히' }) === '물 천천히',
  'con audio propio se lee ese texto',
)
comprobar(
  textoAudio({ id: 'x', coreano: '물', espanol: 'agua' }) === '물',
  'sin audio propio se respalda al coreano',
)

// Modo traducción: izquierda en español, derecha en coreano con romanización.
const traduccion = construirCartas({ pares: paresDePrueba() }, 'semilla-1')

comprobar(traduccion.modoAudio === false, 'sin modo hay modo traducción')
comprobar(
  traduccion.ladoIzquierda === 'espanol' && traduccion.ladoDerecha === 'coreano',
  'los lados son español y coreano',
)
comprobar(
  traduccion.izquierda.length === 5 && traduccion.derecha.length === 5,
  'cada columna trae los 5 pares',
)
comprobar(
  traduccion.izquierda.every((carta) => carta.lado === 'espanol') &&
    traduccion.derecha.every((carta) => carta.lado === 'coreano'),
  'cada carta marca su lado',
)
comprobar(
  traduccion.derecha.every(
    (carta) =>
      carta.secundario === paresDePrueba().find((par) => par.id === carta.parId)?.romanizacion,
  ),
  'la derecha muestra la romanización',
)

// Determinista por semilla y columnas independientes.
const repetido = construirCartas({ pares: paresDePrueba() }, 'semilla-1')
const otraSemilla = construirCartas({ pares: paresDePrueba() }, 'semilla-2')
const orden = (cartas) => cartas.map((carta) => carta.parId).join(',')

comprobar(
  orden(traduccion.izquierda) === orden(repetido.izquierda) &&
    orden(traduccion.derecha) === orden(repetido.derecha),
  'la misma semilla da el mismo orden',
)
comprobar(
  orden(traduccion.izquierda) !== orden(otraSemilla.izquierda) ||
    orden(traduccion.derecha) !== orden(otraSemilla.derecha),
  'otra semilla cambia algún orden',
)
comprobar(
  orden(traduccion.izquierda) !== orden(traduccion.derecha),
  'las columnas no quedan alineadas por posición',
)

// Modo audio: izquierda en coreano, derecha con audio y etiqueta numerada.
const audio = construirCartas({ modo: 'audio', pares: paresDePrueba() }, 'semilla-1')

comprobar(audio.modoAudio === true, 'con modo audio hay modo audio')
comprobar(
  audio.ladoIzquierda === 'coreano' && audio.ladoDerecha === 'audio',
  'los lados son coreano y audio',
)
comprobar(
  audio.izquierda.every(
    (carta) => carta.texto === paresDePrueba().find((par) => par.id === carta.parId)?.coreano,
  ),
  'la izquierda muestra el coreano sin romanización',
)
comprobar(
  audio.derecha.every((carta) => carta.texto === '' && carta.audioTexto !== undefined),
  'la derecha es audio sin texto visible',
)
comprobar(
  audio.derecha.every(
    (carta, indice) => carta.etiquetaAudio === `Escuchar audio ${indice + 1} de 5`,
  ),
  'cada audio trae su etiqueta numerada',
)

const conAudioPropio = construirCartas(
  { modo: 'audio', pares: [{ id: 'p1', coreano: 'ㅏ', espanol: 'vocal a', audio: '아' }] },
  'semilla-1',
)

comprobar(
  conAudioPropio.derecha[0]?.audioTexto === '아',
  'el audio propio del par se usa para leer en voz alta',
)

if (fallos > 0) {
  console.log(`${fallos} comprobaciones fallaron`)
  process.exit(1)
}

console.log('Emparejar: todas las comprobaciones pasaron')
