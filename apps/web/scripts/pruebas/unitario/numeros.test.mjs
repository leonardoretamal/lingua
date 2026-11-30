// Integridad de los datos de los números coreanos y de la paginación.

import {
  CONTADORES,
  EJEMPLOS_HORA,
  HORAS,
  MEDIA_HORA,
  MINUTOS,
  NUMEROS_NATIVOS,
  NUMEROS_POR_PAGINA,
  NUMEROS_SINO,
  POTENCIAS_SINO,
  PRECIOS,
  TOTAL_NUMEROS,
  TOTAL_PAGINAS_NUMEROS,
  formaNativaConContador,
  horaCompleta,
  precioEnWon,
  rangoPaginaNumeros,
  romanizacionSino,
  textoSino,
} from '../../../../../packages/config/src/numeros.ts'
import { comprobar, comprobarIgual, comprobarLanza, describir } from '../apoyo.mjs'

describir('Números nativos')

comprobarIgual(NUMEROS_NATIVOS.length, 99, 'hay 99 números nativos')
comprobar(
  NUMEROS_NATIVOS.every((numero, indice) => numero.valor === indice + 1),
  'los valores nativos van de 1 a 99 en orden',
)
comprobar(
  NUMEROS_NATIVOS.every(
    (numero) => numero.hangul && numero.romanizacion && numero.traduccion && numero.audio,
  ),
  'cada número nativo tiene hangul, romanización, traducción y audio',
)
comprobarIgual(
  new Set(NUMEROS_NATIVOS.map((numero) => numero.hangul)).size,
  99,
  'no hay hangul nativo duplicado',
)
comprobarIgual(
  new Set(NUMEROS_NATIVOS.map((numero) => numero.romanizacion)).size,
  99,
  'no hay romanización nativa duplicada',
)
comprobarIgual(NUMEROS_NATIVOS[3]?.hangul, '넷', 'el cuatro nativo se escribe 넷')
comprobarIgual(NUMEROS_NATIVOS[19]?.hangul, '스물', 'el veinte nativo se escribe 스물')
comprobarIgual(
  NUMEROS_NATIVOS[19]?.formaConContador,
  '스무',
  'veinte cambia a 스무 ante un contador',
)
comprobarIgual(
  NUMEROS_NATIVOS[98]?.hangul,
  '아흔아홉',
  'el noventa y nueve nativo se escribe 아흔아홉',
)

describir('Formas nativas ante un contador')

comprobarIgual(formaNativaConContador(1), '한', 'uno cambia a 한')
comprobarIgual(formaNativaConContador(2), '두', 'dos cambia a 두')
comprobarIgual(formaNativaConContador(3), '세', 'tres cambia a 세')
comprobarIgual(formaNativaConContador(4), '네', 'cuatro cambia a 네')
comprobarIgual(formaNativaConContador(10), '열', 'diez se mantiene 열')
comprobarIgual(formaNativaConContador(11), '열한', 'once se forma 열한')
comprobarIgual(formaNativaConContador(20), '스무', 'veinte suelto ante contador es 스무')
comprobarIgual(formaNativaConContador(21), '스물한', 'veintiuno se forma 스물한')
comprobarIgual(formaNativaConContador(99), '아흔아홉', 'noventa y nueve se mantiene 아흔아홉')
comprobarLanza(() => formaNativaConContador(100), 'cien no tiene forma nativa con contador')

describir('Números sino-coreanos')

comprobarIgual(NUMEROS_SINO.length, 99, 'hay 99 números sino-coreanos')
comprobar(
  NUMEROS_SINO.every((numero, indice) => numero.valor === indice + 1),
  'los valores sino-coreanos van de 1 a 99 en orden',
)
comprobar(
  NUMEROS_SINO.every(
    (numero) => numero.hangul && numero.romanizacion && numero.traduccion && numero.audio,
  ),
  'cada número sino-coreano tiene hangul, romanización, traducción y audio',
)
comprobarIgual(
  new Set(NUMEROS_SINO.map((numero) => numero.hangul)).size,
  99,
  'no hay hangul sino-coreano duplicado',
)
comprobarIgual(NUMEROS_SINO[0]?.hangul, '일', 'el uno sino-coreano es 일')
comprobarIgual(NUMEROS_SINO[9]?.hangul, '십', 'el diez sino-coreano es 십')
comprobarIgual(NUMEROS_SINO[10]?.hangul, '십일', 'el once sino-coreano es 십일')
comprobarIgual(NUMEROS_SINO[19]?.hangul, '이십', 'el veinte sino-coreano es 이십')
comprobarIgual(NUMEROS_SINO[20]?.hangul, '이십일', 'el veintiuno sino-coreano es 이십일')
comprobarIgual(NUMEROS_SINO[98]?.hangul, '구십구', 'el noventa y nueve sino-coreano es 구십구')

describir('Potencias y composición sino-coreana')

comprobarIgual(
  POTENCIAS_SINO.map((potencia) => potencia.hangul),
  ['백', '천', '만'],
  'las potencias son 백, 천 y 만',
)
comprobarIgual(
  POTENCIAS_SINO.map((potencia) => potencia.romanizacion),
  ['baek', 'cheon', 'man'],
  'las potencias tienen romanización baek, cheon y man',
)
comprobarIgual(textoSino(100), '백', 'cien se dice 백')
comprobarIgual(textoSino(1000), '천', 'mil se dice 천')
comprobarIgual(textoSino(3500), '삼천오백', 'tres mil quinientos se dice 삼천오백')
comprobarIgual(textoSino(10000), '만', 'diez mil se dice 만')
comprobarIgual(textoSino(12000), '만이천', 'doce mil se dice 만이천')
comprobarIgual(textoSino(30000), '삼만', 'treinta mil se dice 삼만')
comprobarIgual(textoSino(21), '이십일', 'veintiuno conserva el 일 de la unidad')
comprobarIgual(textoSino(101), '백일', 'ciento uno conserva el 일 de la unidad')
comprobarIgual(textoSino(10001), '만일', 'diez mil uno conserva el 일 de la unidad')
comprobarIgual(romanizacionSino(15), 'sibo', 'quince enlaza la p con la vocal siguiente')
comprobarIgual(romanizacionSino(21), 'isibil', 'veintiuno enlaza la p con el 일 siguiente')
comprobarIgual(romanizacionSino(101), 'baegil', 'ciento uno enlaza la k con el 일 siguiente')
comprobarIgual(romanizacionSino(10001), 'manil', 'diez mil uno une la n con el 일 siguiente')

describir('Precios')

comprobarIgual(PRECIOS.length, 10, 'hay diez precios de ejemplo')
comprobar(
  PRECIOS.every((precio) => precio.valor > 0 && precio.hangul.endsWith(' 원')),
  'cada precio es positivo y termina en 원',
)
comprobar(
  PRECIOS.every((precio) => precio.romanizacion && precio.traduccion && precio.audio),
  'cada precio tiene romanización, traducción y audio',
)
comprobarIgual(
  precioEnWon(3500),
  {
    valor: 3500,
    hangul: '삼천오백 원',
    romanizacion: 'samcheonobaek won',
    traduccion: '3.500 wones',
    audio: '삼천오백 원',
  },
  'el precio de 3500 wones se compone completo',
)
comprobarIgual(precioEnWon(12000).hangul, '만이천 원', 'doce mil wones se escribe 만이천 원')

describir('Contadores')

comprobarIgual(CONTADORES.length, 9, 'hay nueve contadores esenciales')
comprobarIgual(
  CONTADORES.map((contador) => contador.hangul),
  ['개', '명', '마리', '권', '잔', '병', '시', '분', '원'],
  'los contadores son 개, 명, 마리, 권, 잔, 병, 시, 분 y 원',
)
comprobar(
  CONTADORES.every(
    (contador) =>
      contador.romanizacion &&
      contador.traduccion &&
      contador.ejemplo.hangul &&
      contador.ejemplo.romanizacion &&
      contador.ejemplo.traduccion &&
      contador.audio,
  ),
  'cada contador trae romanización, traducción, ejemplo y audio',
)

describir('La hora')

comprobarIgual(HORAS.length, 12, 'hay doce horas')
comprobar(
  HORAS.every((hora, indice) => hora.hora === indice + 1),
  'las horas van de 1 a 12 en orden',
)
comprobarIgual(HORAS[0]?.hangul, '한 시', 'la una es 한 시')
comprobarIgual(HORAS[11]?.hangul, '열두 시', 'las doce son 열두 시')
comprobarIgual(MINUTOS.length, 59, 'hay 59 minutos')
comprobar(
  MINUTOS.every((minuto, indice) => minuto.minuto === indice + 1 && minuto.hangul.endsWith(' 분')),
  'los minutos van de 1 a 59 y terminan en 분',
)
comprobar(
  MINUTOS.every((minuto) => minuto.romanizacion.endsWith(' bun')),
  'todos los minutos romanizan la terminación bun',
)
comprobarIgual(MEDIA_HORA.hangul, '반', 'la media hora se dice 반')
comprobarIgual(horaCompleta(3, 0).hangul, '세 시', 'las tres en punto es 세 시')
comprobarIgual(horaCompleta(3, 30).hangul, '세 시 반', 'las tres y media es 세 시 반')
comprobarIgual(
  horaCompleta(9, 15).hangul,
  '아홉 시 십오 분',
  'las nueve y cuarto es 아홉 시 십오 분',
)
comprobarIgual(horaCompleta(12, 0).hangul, '열두 시', 'las doce es 열두 시')
comprobarLanza(() => horaCompleta(13, 0), 'la hora 13 queda fuera del rango')
comprobarLanza(() => horaCompleta(3, 60), 'el minuto 60 queda fuera del rango')

describir('Ejemplos de hora')

comprobar(
  EJEMPLOS_HORA.some((ejemplo) => ejemplo.hangul === '지금 몇 시예요?'),
  'está la pregunta por la hora',
)
comprobar(
  EJEMPLOS_HORA.some((ejemplo) => ejemplo.traduccion === 'Nos vemos a las tres.'),
  'está la cita a las tres',
)
comprobar(
  EJEMPLOS_HORA.every((ejemplo) => ejemplo.romanizacion && ejemplo.traduccion && ejemplo.audio),
  'cada ejemplo trae romanización, traducción y audio',
)

describir('Paginación de los números')

comprobarIgual(NUMEROS_POR_PAGINA, 10, 'cada página muestra diez números')
comprobarIgual(TOTAL_NUMEROS, 99, 'el total es de 99 números por sistema')
comprobarIgual(TOTAL_PAGINAS_NUMEROS, 10, 'el total es de diez páginas por sistema')

const alcanzados = []

for (let pagina = 1; pagina <= TOTAL_PAGINAS_NUMEROS; pagina += 1) {
  const rango = rangoPaginaNumeros(pagina)
  comprobarIgual(
    rango.desde,
    (pagina - 1) * NUMEROS_POR_PAGINA + 1,
    `la página ${pagina} empieza en su decena`,
  )

  for (let valor = rango.desde; valor <= rango.hasta; valor += 1) {
    alcanzados.push(valor)
  }
}

comprobarIgual(alcanzados.length, 99, 'las diez páginas cubren 99 números sin huecos')
comprobarIgual(new Set(alcanzados).size, 99, 'ningún número aparece en dos páginas')
comprobarIgual(alcanzados[0], 1, 'la primera página empieza en 1')
comprobarIgual(alcanzados[98], 99, 'la última página termina en 99')
comprobarIgual(
  rangoPaginaNumeros(10),
  { desde: 91, hasta: 99, etiqueta: 'Del 91 al 99' },
  'la décima página va del 91 al 99',
)
comprobarLanza(() => rangoPaginaNumeros(0), 'la página 0 no existe')
comprobarLanza(() => rangoPaginaNumeros(11), 'la página 11 no existe')
