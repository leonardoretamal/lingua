// Contrato del endpoint de protección de racha y coherencia del resumen de misiones.

import { Temporal } from 'temporal-polyfill'

import {
  esquemaMisionProteccion,
  esquemaResumenProteccionRacha,
  esquemaRespuestaProtegerRacha,
  esquemaSolicitudProtegerRacha,
} from '../../../lib/proteccion-racha-esquemas.ts'
import {
  CONGELADAS_POR_MES,
  COSTO_FIN_DE_SEMANA,
  calcularProgresoCanje,
  clavesMisionesVigentes,
  construirMisionesConEstado,
  domingoDeSabado,
  etiquetaRangoFinDeSemana,
  proximoSabadoCanje,
  validarSabadoCanje,
} from '../../../lib/proteccion-racha.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

const fecha = (valor) => Temporal.PlainDate.from(valor)

describir('Solicitud de canje de fin de semana')

comprobar(
  esquemaSolicitudProtegerRacha.safeParse({ sabado: '2026-12-26' }).success,
  'un sábado con formato AAAA-MM-DD pasa el contrato',
)
comprobar(
  !esquemaSolicitudProtegerRacha.safeParse({ sabado: '2026-02-30' }).success,
  'una fecha inexistente se rechaza en el contrato',
)
comprobar(
  !esquemaSolicitudProtegerRacha.safeParse({ sabado: '26/12/2026' }).success,
  'un formato de fecha distinto se rechaza en el contrato',
)
comprobar(
  !esquemaSolicitudProtegerRacha.safeParse({}).success,
  'una solicitud sin sábado se rechaza',
)
comprobarIgual(
  esquemaSolicitudProtegerRacha.parse({ sabado: '2026-12-26', extra: 'ignorado' }),
  { sabado: '2026-12-26' },
  'el contrato conserva solo el campo sabado',
)

describir('Resumen de protección de racha')

const hoy = fecha('2026-12-21')
const sabado = proximoSabadoCanje(hoy)
const domingo = domingoDeSabado(sabado)
const estadoMisiones = construirMisionesConEstado(new Set(), hoy)
const progreso = calcularProgresoCanje(20)

const resumen = {
  racha: 7,
  puntos: 20,
  costoFinDeSemana: COSTO_FIN_DE_SEMANA,
  faltanPuntos: progreso.faltan,
  puedeCanjear: progreso.alcanza,
  porcentajeAlCosto: progreso.porcentaje,
  congeladasAutomaticas: 2,
  congeladasPorMes: CONGELADAS_POR_MES,
  zonaHoraria: 'America/Lima',
  misiones: estadoMisiones.misiones,
  proximaMision: estadoMisiones.proximaMision,
  proximoFinDeSemana: {
    sabado: sabado.toString(),
    domingo: domingo.toString(),
    protegido: false,
    etiqueta: etiquetaRangoFinDeSemana(sabado),
  },
}

const resumenValidado = esquemaResumenProteccionRacha.safeParse(resumen)

comprobar(resumenValidado.success, 'el resumen generado con las reglas cumple el contrato')

if (resumenValidado.success) {
  comprobarIgual(resumenValidado.data.misiones.length, 5, 'el resumen expone las cinco misiones')
  comprobarIgual(
    resumenValidado.data.misiones.filter((mision) => mision.periodo === 'diaria').length,
    3,
    'el resumen separa tres misiones diarias',
  )
  comprobarIgual(
    resumenValidado.data.misiones.filter((mision) => mision.periodo === 'semanal').length,
    2,
    'el resumen separa dos misiones semanales',
  )
  comprobarIgual(
    resumenValidado.data.proximaMision?.id,
    'leccion',
    'el resumen incluye la próxima misión pendiente',
  )
  comprobarIgual(
    resumenValidado.data.proximoFinDeSemana.etiqueta,
    'sábado 26 y domingo 27 de diciembre',
    'el resumen incluye la etiqueta legible del próximo fin de semana',
  )
}

comprobar(
  !esquemaResumenProteccionRacha.safeParse({ ...resumen, puntos: -1 }).success,
  'un saldo negativo se rechaza en el contrato',
)
comprobar(
  !esquemaResumenProteccionRacha.safeParse({ ...resumen, porcentajeAlCosto: 101 }).success,
  'un progreso mayor a cien se rechaza en el contrato',
)
comprobar(
  !esquemaResumenProteccionRacha.safeParse({ ...resumen, misiones: [{ id: 'mision-inventada' }] })
    .success,
  'una misión fuera del catálogo se rechaza en el contrato',
)
comprobar(
  esquemaResumenProteccionRacha.safeParse({ ...resumen, proximaMision: null }).success,
  'la próxima misión puede ser nula cuando todas están completas',
)
comprobar(
  !esquemaMisionProteccion.safeParse({
    id: 'meta',
    nombre: 'Meta diaria cumplida',
    descripcion: 'Alcanza tu meta diaria de XP hoy.',
    puntos: 0,
    periodo: 'diaria',
    completada: false,
  }).success,
  'una misión con cero puntos se rechaza en el contrato',
)

describir('Respuesta del endpoint de canje')

const respuesta = esquemaRespuestaProtegerRacha.safeParse({ resumen })

comprobar(respuesta.success, 'la respuesta de canje válida cumple el contrato')
comprobar(
  !esquemaRespuestaProtegerRacha.safeParse({}).success,
  'una respuesta sin resumen se rechaza',
)
comprobar(
  !esquemaRespuestaProtegerRacha.safeParse({
    resumen: { ...resumen, proximoFinDeSemana: { ...resumen.proximoFinDeSemana, sabado: 'x' } },
  }).success,
  'un sábado con formato inválido se rechaza en la respuesta',
)

describir('Flujo puro de canje')

const validacion = validarSabadoCanje(sabado.toString(), hoy)

comprobarIgual(validacion.valida, true, 'el próximo sábado calculado pasa la validación de canje')
comprobarIgual(
  validarSabadoCanje(domingo.toString(), hoy).valida,
  false,
  'el domingo no pasa la validación de canje',
)
comprobarIgual(
  clavesMisionesVigentes(hoy).includes('mision:reto:2026-W52'),
  true,
  'las claves vigentes incluyen la semana ISO del reto',
)

const completo = construirMisionesConEstado(new Set(clavesMisionesVigentes(hoy)), hoy)

comprobarIgual(
  esquemaResumenProteccionRacha.safeParse({
    ...resumen,
    misiones: completo.misiones,
    proximaMision: completo.proximaMision,
  }).success,
  true,
  'un resumen con todas las misiones completas y próxima misión nula sigue siendo válido',
)
