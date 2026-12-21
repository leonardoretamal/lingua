// Reglas puras de protección de racha: fechas locales, fin de semana, misiones y racha.

import { Temporal } from 'temporal-polyfill'

import { PUNTOS_PROTECCION, XP_POR_MINUTO_META } from '@lingua/config'

import {
  CONGELADAS_POR_MES,
  ZONA_HORARIA_POR_DEFECTO,
  calcularDiferenciaEfectiva,
  calcularProgresoCanje,
  calcularRachaAlPracticar,
  calificaMisionConstancia,
  calificaMisionMeta,
  calificaMisionRepaso,
  claveCanjeFinDeSemana,
  claveMisionPara,
  claveSemanaIso,
  clavesMisionesVigentes,
  construirMisionesConEstado,
  contarDiasProtegidosEntre,
  domingoDeSabado,
  domingoDeSemana,
  etiquetaRangoFinDeSemana,
  fechaLocal,
  lunesDeSemana,
  mesLocal,
  misionesCumplidas,
  parsearFechaLocal,
  proximoSabadoCanje,
  rangoDelDiaLocal,
  validarSabadoCanje,
  zonaHorariaSegura,
} from '../../../lib/proteccion-racha.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

const fecha = (valor) => Temporal.PlainDate.from(valor)
const instante = (valor) => Temporal.Instant.from(valor)

describir('Zona horaria y fecha local')

comprobarIgual(ZONA_HORARIA_POR_DEFECTO, 'America/Lima', 'la zona por defecto es America/Lima')
comprobarIgual(zonaHorariaSegura('Asia/Seoul'), 'Asia/Seoul', 'una zona IANA válida se conserva')
comprobarIgual(
  zonaHorariaSegura('Zona/Inventada'),
  'America/Lima',
  'una zona inválida cae a la zona por defecto',
)
comprobarIgual(zonaHorariaSegura(null), 'America/Lima', 'una zona vacía cae a la zona por defecto')

comprobarIgual(
  fechaLocal(instante('2026-12-22T02:00:00Z'), 'America/Lima').toString(),
  '2026-12-21',
  'en Lima un instante de la madrugada UTC todavía es el día anterior',
)
comprobarIgual(
  fechaLocal(instante('2026-12-22T02:00:00Z'), 'Asia/Seoul').toString(),
  '2026-12-22',
  'en Seúl el mismo instante ya es el día siguiente',
)
comprobarIgual(
  mesLocal(fechaLocal(instante('2027-01-01T02:00:00Z'), 'America/Lima')),
  '2026-12',
  'el mes local en Lima puede seguir siendo el mes anterior al de UTC',
)
comprobarIgual(
  rangoDelDiaLocal(fecha('2026-12-21'), 'America/Lima').inicioMs,
  Temporal.ZonedDateTime.from({
    timeZone: 'America/Lima',
    year: 2026,
    month: 12,
    day: 21,
    hour: 0,
    minute: 0,
    second: 0,
    millisecond: 0,
    microsecond: 0,
    nanosecond: 0,
  }).toInstant().epochMilliseconds,
  'el inicio del día local en Lima es medianoche de Lima',
)
comprobarIgual(
  rangoDelDiaLocal(fecha('2026-12-21'), 'America/Lima').finMs -
    rangoDelDiaLocal(fecha('2026-12-21'), 'America/Lima').inicioMs,
  24 * 60 * 60 * 1000,
  'un día sin cambio de horario en Lima dura 24 horas',
)

describir('Semana ISO, lunes y fin de semana')

comprobarIgual(fecha('2026-12-21').dayOfWeek, 1, 'el 21 de diciembre de 2026 es lunes')
comprobarIgual(
  lunesDeSemana(fecha('2026-12-24')).toString(),
  '2026-12-21',
  'un jueves pertenece al lunes 21 de diciembre',
)
comprobarIgual(
  domingoDeSemana(fecha('2026-12-24')).toString(),
  '2026-12-27',
  'un jueves pertenece al domingo 27 de diciembre',
)
comprobarIgual(
  claveSemanaIso(fecha('2026-12-21')),
  '2026-W52',
  'la semana ISO del 21 de diciembre de 2026 es la 52',
)
comprobarIgual(
  claveSemanaIso(fecha('2025-12-29')),
  '2026-W01',
  'la semana ISO del 29 de diciembre de 2025 es la 1 de 2026',
)

comprobarIgual(
  proximoSabadoCanje(fecha('2026-12-21')).toString(),
  '2026-12-26',
  'un lunes protege el sábado 26 de diciembre',
)
comprobarIgual(
  proximoSabadoCanje(fecha('2026-12-26')).toString(),
  '2026-12-26',
  'un sábado puede proteger el fin de semana de hoy',
)
comprobarIgual(
  proximoSabadoCanje(fecha('2026-12-27')).toString(),
  '2027-01-02',
  'un domingo protege el próximo sábado',
)
comprobarIgual(
  domingoDeSabado(fecha('2026-12-26')).toString(),
  '2026-12-27',
  'el domingo del fin de semana es el día siguiente al sábado',
)
comprobarIgual(
  etiquetaRangoFinDeSemana(fecha('2026-12-26')),
  'sábado 26 y domingo 27 de diciembre',
  'la etiqueta del fin de semana dentro del mismo mes es legible',
)
comprobarIgual(
  etiquetaRangoFinDeSemana(fecha('2026-12-26')).includes('diciembre'),
  true,
  'la etiqueta del fin de semana nombra el mes',
)
comprobarIgual(
  etiquetaRangoFinDeSemana(fecha('2022-12-31')),
  'sábado 31 de diciembre de 2022 y domingo 1 de enero de 2023',
  'la etiqueta del fin de semana que cruza de año incluye ambos años',
)

describir('Validación del sábado de canje')

comprobar(
  parsearFechaLocal('2026-12-26')?.toString() === '2026-12-26',
  'una fecha calendario válida se interpreta como PlainDate',
)
comprobarIgual(parsearFechaLocal('2026-02-30'), null, 'una fecha inexistente se rechaza')
comprobarIgual(parsearFechaLocal('26-12-2026'), null, 'un formato distinto se rechaza')

comprobarIgual(
  validarSabadoCanje('2026-12-26', fecha('2026-12-26')),
  {
    valida: true,
    sabado: fecha('2026-12-26'),
    domingo: fecha('2026-12-27'),
  },
  'el sábado de hoy es un canje válido en sábado',
)
comprobarIgual(
  validarSabadoCanje('2026-12-26', fecha('2026-12-27')),
  { valida: false, motivo: 'no-es-proximo-sabado' },
  'un sábado pasado no se puede proteger en domingo',
)
comprobarIgual(
  validarSabadoCanje('2027-01-09', fecha('2026-12-21')),
  { valida: false, motivo: 'no-es-proximo-sabado' },
  'un sábado posterior al próximo se rechaza',
)
comprobarIgual(
  validarSabadoCanje('2026-12-27', fecha('2026-12-21')),
  { valida: false, motivo: 'no-es-sabado' },
  'un domingo se rechaza como sábado de canje',
)
comprobarIgual(
  validarSabadoCanje('2026-13-01', fecha('2026-12-21')),
  { valida: false, motivo: 'formato' },
  'una fecha con formato inválido se rechaza',
)

describir('Días protegidos y racha')

const finProtegido = { sabado: '2026-12-26', domingo: '2026-12-27' }

comprobarIgual(
  contarDiasProtegidosEntre(fecha('2026-12-25'), fecha('2026-12-28'), [finProtegido]),
  2,
  'sábado y domingo protegidos cuentan como dos días entre el viernes y el lunes',
)
comprobarIgual(
  contarDiasProtegidosEntre(fecha('2026-12-26'), fecha('2026-12-28'), [finProtegido]),
  1,
  'si ya se practicó el sábado solo el domingo queda como día protegido',
)
comprobarIgual(
  contarDiasProtegidosEntre(fecha('2026-12-20'), fecha('2026-12-25'), [finProtegido]),
  0,
  'un fin de semana fuera del intervalo no resta días',
)
comprobarIgual(
  calcularDiferenciaEfectiva(fecha('2026-12-25'), fecha('2026-12-28'), [finProtegido]),
  1,
  'del viernes al lunes con fin de semana protegido la diferencia efectiva es 1',
)
comprobarIgual(
  calcularDiferenciaEfectiva(fecha('2026-12-25'), fecha('2026-12-28')),
  3,
  'sin protección del viernes al lunes la diferencia es 3',
)

const previoViernes = { racha: 5, congeladas: 2, ultimaFecha: '2026-12-25' }

comprobarIgual(
  calcularRachaAlPracticar(previoViernes, fecha('2026-12-28'), [finProtegido]),
  { racha: 6, congeladas: 2, congeladaUsada: false },
  'con el fin de semana protegido la racha suma el lunes sin gastar congeladas',
)
comprobarIgual(
  calcularRachaAlPracticar(previoViernes, fecha('2026-12-28')),
  { racha: 5, congeladas: 0, congeladaUsada: true },
  'sin protección el hueco de dos días consume dos congeladas y conserva la racha',
)
comprobarIgual(
  calcularRachaAlPracticar(
    { racha: 5, congeladas: CONGELADAS_POR_MES, ultimaFecha: '2026-12-24' },
    fecha('2026-12-28'),
    [finProtegido],
  ),
  { racha: 5, congeladas: 1, congeladaUsada: true },
  'con un día no protegido de más el hueco sigue consumiendo congeladas',
)
comprobarIgual(
  calcularRachaAlPracticar(
    { racha: 5, congeladas: 1, ultimaFecha: '2026-12-23' },
    fecha('2026-12-28'),
  ),
  { racha: 1, congeladas: 1, congeladaUsada: false },
  'si faltan congeladas para cubrir el hueco la racha reinicia sin descontarlas',
)
comprobarIgual(
  calcularRachaAlPracticar(
    { racha: 5, congeladas: 2, ultimaFecha: '2026-12-27' },
    fecha('2026-12-27'),
  ),
  { racha: 5, congeladas: 2, congeladaUsada: false },
  'practicar dos veces el mismo día conserva la racha',
)
comprobarIgual(
  calcularRachaAlPracticar(
    { racha: 0, congeladas: CONGELADAS_POR_MES, ultimaFecha: null },
    fecha('2026-12-21'),
  ),
  { racha: 1, congeladas: CONGELADAS_POR_MES, congeladaUsada: false },
  'la primera práctica arranca la racha en 1',
)

describir('Claves de misiones y canje')

comprobarIgual(
  claveMisionPara('leccion', fecha('2026-12-21')),
  'mision:leccion:2026-12-21',
  'la clave de la lección usa la fecha local',
)
comprobarIgual(
  claveMisionPara('repaso', fecha('2026-12-21')),
  'mision:repaso:2026-12-21',
  'la clave del repaso usa la fecha local',
)
comprobarIgual(
  claveMisionPara('meta', fecha('2026-12-21')),
  'mision:meta:2026-12-21',
  'la clave de la meta diaria usa la fecha local',
)
comprobarIgual(
  claveMisionPara('reto', fecha('2026-12-21')),
  'mision:reto:2026-W52',
  'la clave del reto usa la semana ISO local',
)
comprobarIgual(
  claveMisionPara('constancia', fecha('2026-12-24')),
  'mision:constancia:2026-12-21',
  'la clave de constancia usa el lunes de la semana local',
)
comprobarIgual(
  claveCanjeFinDeSemana(fecha('2026-12-26')),
  'canje:2026-12-26',
  'la clave del canje usa el sábado protegido',
)
comprobarIgual(
  clavesMisionesVigentes(fecha('2026-12-21')),
  [
    'mision:leccion:2026-12-21',
    'mision:repaso:2026-12-21',
    'mision:meta:2026-12-21',
    'mision:reto:2026-W52',
    'mision:constancia:2026-12-21',
  ],
  'las claves vigentes cubren las cinco misiones del periodo',
)

describir('Condiciones de misiones')

comprobar(!calificaMisionRepaso(4, 100), 'cuatro ejercicios de repaso no alcanzan para la misión')
comprobar(!calificaMisionRepaso(5, 59), 'promedio menor a 60 no alcanza para la misión de repaso')
comprobar(
  calificaMisionRepaso(
    PUNTOS_PROTECCION.minEjerciciosRepaso,
    PUNTOS_PROTECCION.promedioMinimoRepaso,
  ),
  'el mínimo exacto de ejercicios y promedio sí alcanza para la misión de repaso',
)
comprobar(
  !calificaMisionMeta(5 * XP_POR_MINUTO_META - 1, 5),
  'un XP menor a la meta diaria no cumple la misión de meta',
)
comprobar(
  calificaMisionMeta(5 * XP_POR_MINUTO_META, 5),
  'la meta exacta de XP cumple la misión de meta',
)
comprobar(
  calificaMisionMeta(15 * XP_POR_MINUTO_META, 15),
  'una meta de 15 minutos exige su propio XP',
)
comprobar(
  !calificaMisionConstancia(PUNTOS_PROTECCION.diasConstanciaSemanal - 1),
  'un día menos que el mínimo no cumple la constancia semanal',
)
comprobar(
  calificaMisionConstancia(PUNTOS_PROTECCION.diasConstanciaSemanal),
  'el mínimo de días distintos cumple la constancia semanal',
)

const contextoBase = {
  fecha: fecha('2026-12-21'),
  esCierreLeccion: false,
  esReto: false,
  xpDelDia: 0,
  metaDiariaMinutos: 5,
  diasConPracticaSemana: 1,
}

comprobarIgual(
  misionesCumplidas({ ...contextoBase, esCierreLeccion: true }).map((mision) => mision.id),
  ['leccion'],
  'cerrar una lección aprobada propone la misión de lección',
)
comprobarIgual(
  misionesCumplidas({ ...contextoBase, esCierreLeccion: true })[0],
  {
    id: 'leccion',
    clave: 'mision:leccion:2026-12-21',
    puntos: PUNTOS_PROTECCION.leccion,
    motivo: 'Lección completada',
  },
  'la misión de lección entrega su clave, motivo y puntos',
)
comprobarIgual(
  misionesCumplidas({
    ...contextoBase,
    repaso: { respondidos: 5, promedio: 60 },
  }).map((mision) => mision.id),
  ['repaso'],
  'un repaso suficiente propone la misión de repaso',
)
comprobarIgual(
  misionesCumplidas({
    ...contextoBase,
    repaso: { respondidos: 4, promedio: 100 },
  }).map((mision) => mision.id),
  [],
  'un repaso insuficiente no propone misión',
)
comprobarIgual(
  misionesCumplidas({
    ...contextoBase,
    esReto: true,
    xpDelDia: 5 * XP_POR_MINUTO_META,
    diasConPracticaSemana: 4,
  }).map((mision) => mision.id),
  ['meta', 'reto', 'constancia'],
  'reto, meta y constancia se proponen cuando cumplen sus condiciones',
)
comprobarIgual(
  misionesCumplidas({
    ...contextoBase,
    esCierreLeccion: true,
    repaso: { respondidos: 6, promedio: 80 },
    esReto: true,
    xpDelDia: 120,
    diasConPracticaSemana: 4,
  }).map((mision) => mision.id),
  ['leccion', 'repaso', 'meta', 'reto', 'constancia'],
  'las cinco misiones se proponen en orden cuando todo se cumple',
)

describir('Estado de misiones')

const sinCompletadas = construirMisionesConEstado(new Set(), fecha('2026-12-21'))
comprobarIgual(sinCompletadas.misiones.length, 5, 'el resumen lista las cinco misiones')
comprobarIgual(
  sinCompletadas.misiones.filter((mision) => !mision.completada).length,
  5,
  'sin movimientos todas las misiones están pendientes',
)
comprobarIgual(
  sinCompletadas.proximaMision?.id,
  'leccion',
  'la primera misión pendiente es la próxima',
)

const conCompletadas = construirMisionesConEstado(
  new Set(['mision:leccion:2026-12-21', 'mision:reto:2026-W52']),
  fecha('2026-12-21'),
)
comprobarIgual(
  conCompletadas.misiones.find((mision) => mision.id === 'leccion')?.completada,
  true,
  'una misión con movimiento vigente se marca completada',
)
comprobarIgual(
  conCompletadas.misiones.find((mision) => mision.id === 'reto')?.completada,
  true,
  'el reto con movimiento de la semana se marca completado',
)
comprobarIgual(
  conCompletadas.misiones.find((mision) => mision.id === 'repaso')?.completada,
  false,
  'una misión sin movimiento queda pendiente',
)
comprobarIgual(
  conCompletadas.proximaMision?.id,
  'repaso',
  'la próxima misión es la primera pendiente',
)

const todasCompletadas = construirMisionesConEstado(
  new Set(clavesMisionesVigentes(fecha('2026-12-21'))),
  fecha('2026-12-21'),
)
comprobarIgual(
  todasCompletadas.proximaMision,
  null,
  'con todas las misiones completas no hay próxima misión',
)

describir('Progreso al costo de protección')

comprobarIgual(
  calcularProgresoCanje(0),
  { porcentaje: 0, faltan: PUNTOS_PROTECCION.costoFinDeSemana, alcanza: false },
  'con cero puntos el progreso es cero y faltan los cuarenta',
)
comprobarIgual(
  calcularProgresoCanje(20),
  { porcentaje: 50, faltan: 20, alcanza: false },
  'con veinte puntos el progreso es la mitad',
)
comprobarIgual(
  calcularProgresoCanje(PUNTOS_PROTECCION.costoFinDeSemana),
  { porcentaje: 100, faltan: 0, alcanza: true },
  'con el costo exacto el canje ya está disponible',
)
comprobarIgual(
  calcularProgresoCanje(120),
  { porcentaje: 100, faltan: 0, alcanza: true },
  'los puntos por encima del costo no superan el cien por ciento',
)
