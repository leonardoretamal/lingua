import { MENSAJES_PROTECCION, PUNTOS_PROTECCION, XP_POR_MINUTO_META } from '@lingua/config'
import { Temporal } from 'temporal-polyfill'

export const ZONA_HORARIA_POR_DEFECTO = 'America/Lima'
export const CONGELADAS_POR_MES = 2
export const COSTO_FIN_DE_SEMANA = PUNTOS_PROTECCION.costoFinDeSemana

export type IdMisionProteccion = 'leccion' | 'repaso' | 'meta' | 'reto' | 'constancia'

export interface DefinicionMisionProteccion {
  id: IdMisionProteccion
  nombre: string
  descripcion: string
  puntos: number
  periodo: 'diaria' | 'semanal'
}

export interface EstadoMisionProteccion extends DefinicionMisionProteccion {
  completada: boolean
}

export interface ResumenMisiones {
  misiones: EstadoMisionProteccion[]
  proximaMision: EstadoMisionProteccion | null
}

export interface CandidataMision {
  id: IdMisionProteccion
  clave: string
  puntos: number
  motivo: string
}

export interface RangoFinDeSemanaProtegido {
  sabado: string
  domingo: string
}

export interface EstadoRachaPrevio {
  racha: number
  congeladas: number
  ultimaFecha: string | null
}

export interface ResultadoRacha {
  racha: number
  congeladas: number
  congeladaUsada: boolean
}

export interface ProgresoCanje {
  porcentaje: number
  faltan: number
  alcanza: boolean
}

export interface RangoDiaLocal {
  inicioMs: number
  finMs: number
}

export type MotivoCanjeInvalido = 'formato' | 'no-es-sabado' | 'no-es-proximo-sabado'

export type ValidacionSabadoCanje =
  | { valida: true; sabado: Temporal.PlainDate; domingo: Temporal.PlainDate }
  | { valida: false; motivo: MotivoCanjeInvalido }

export const MISIONES_PROTECCION: readonly DefinicionMisionProteccion[] = [
  {
    id: 'leccion',
    nombre: MENSAJES_PROTECCION.leccion,
    descripcion: 'Completa una lección aprobada hoy.',
    puntos: PUNTOS_PROTECCION.leccion,
    periodo: 'diaria',
  },
  {
    id: 'repaso',
    nombre: MENSAJES_PROTECCION.repaso,
    descripcion: `Responde al menos ${PUNTOS_PROTECCION.minEjerciciosRepaso} ejercicios de repaso hoy con promedio ${PUNTOS_PROTECCION.promedioMinimoRepaso} o más.`,
    puntos: PUNTOS_PROTECCION.repaso,
    periodo: 'diaria',
  },
  {
    id: 'meta',
    nombre: MENSAJES_PROTECCION.metaDiaria,
    descripcion: 'Alcanza tu meta diaria de XP hoy.',
    puntos: PUNTOS_PROTECCION.metaDiaria,
    periodo: 'diaria',
  },
  {
    id: 'reto',
    nombre: MENSAJES_PROTECCION.reto,
    descripcion: 'Completa el reto semanal de gramática.',
    puntos: PUNTOS_PROTECCION.reto,
    periodo: 'semanal',
  },
  {
    id: 'constancia',
    nombre: MENSAJES_PROTECCION.constanciaSemanal,
    descripcion: `Practica al menos ${PUNTOS_PROTECCION.diasConstanciaSemanal} días distintos entre el lunes y el domingo.`,
    puntos: PUNTOS_PROTECCION.constanciaSemanal,
    periodo: 'semanal',
  },
]

const MOTIVOS_MISION: Record<IdMisionProteccion, string> = {
  leccion: MENSAJES_PROTECCION.leccion,
  repaso: MENSAJES_PROTECCION.repaso,
  meta: MENSAJES_PROTECCION.metaDiaria,
  reto: MENSAJES_PROTECCION.reto,
  constancia: MENSAJES_PROTECCION.constanciaSemanal,
}

const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
]

export function zonaHorariaSegura(zona: string | null | undefined): string {
  if (!zona) {
    return ZONA_HORARIA_POR_DEFECTO
  }

  try {
    new Intl.DateTimeFormat('es', { timeZone: zona })
    return zona
  } catch {
    return ZONA_HORARIA_POR_DEFECTO
  }
}

export function fechaLocal(instante: Temporal.Instant, zona: string): Temporal.PlainDate {
  return instante.toZonedDateTimeISO(zonaHorariaSegura(zona)).toPlainDate()
}

export function mesLocal(fecha: Temporal.PlainDate): string {
  return `${fecha.year}-${String(fecha.month).padStart(2, '0')}`
}

export function lunesDeSemana(fecha: Temporal.PlainDate): Temporal.PlainDate {
  return fecha.subtract({ days: fecha.dayOfWeek - 1 })
}

export function domingoDeSemana(fecha: Temporal.PlainDate): Temporal.PlainDate {
  return lunesDeSemana(fecha).add({ days: 6 })
}

export function proximoSabadoCanje(fecha: Temporal.PlainDate): Temporal.PlainDate {
  const diasHastaSabado = (6 - fecha.dayOfWeek + 7) % 7
  return fecha.add({ days: diasHastaSabado })
}

export function domingoDeSabado(sabado: Temporal.PlainDate): Temporal.PlainDate {
  return sabado.add({ days: 1 })
}

export function parsearFechaLocal(valor: string): Temporal.PlainDate | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    return null
  }

  try {
    const fecha = Temporal.PlainDate.from(valor)
    return fecha.toString() === valor ? fecha : null
  } catch {
    return null
  }
}

export function claveSemanaIso(fecha: Temporal.PlainDate): string {
  return `${fecha.yearOfWeek}-W${String(fecha.weekOfYear).padStart(2, '0')}`
}

export function claveMisionPara(id: IdMisionProteccion, fecha: Temporal.PlainDate): string {
  switch (id) {
    case 'leccion':
      return `mision:leccion:${fecha.toString()}`
    case 'repaso':
      return `mision:repaso:${fecha.toString()}`
    case 'meta':
      return `mision:meta:${fecha.toString()}`
    case 'reto':
      return `mision:reto:${claveSemanaIso(fecha)}`
    case 'constancia':
      return `mision:constancia:${lunesDeSemana(fecha).toString()}`
  }
}

export function clavesMisionesVigentes(fecha: Temporal.PlainDate): string[] {
  return MISIONES_PROTECCION.map((mision) => claveMisionPara(mision.id, fecha))
}

export function claveCanjeFinDeSemana(sabado: Temporal.PlainDate): string {
  return `canje:${sabado.toString()}`
}

export function etiquetaRangoFinDeSemana(sabado: Temporal.PlainDate): string {
  const domingo = domingoDeSabado(sabado)
  const mesSabado = MESES[sabado.month - 1] ?? ''
  const mesDomingo = MESES[domingo.month - 1] ?? ''

  if (sabado.year === domingo.year && sabado.month === domingo.month) {
    return `sábado ${sabado.day} y domingo ${domingo.day} de ${mesSabado}`
  }

  if (sabado.year === domingo.year) {
    return `sábado ${sabado.day} de ${mesSabado} y domingo ${domingo.day} de ${mesDomingo}`
  }

  return `sábado ${sabado.day} de ${mesSabado} de ${sabado.year} y domingo ${domingo.day} de ${mesDomingo} de ${domingo.year}`
}

export function rangoDelDiaLocal(fecha: Temporal.PlainDate, zona: string): RangoDiaLocal {
  const zonaSegura = zonaHorariaSegura(zona)
  const siguiente = fecha.add({ days: 1 })
  const inicio = Temporal.ZonedDateTime.from({
    timeZone: zonaSegura,
    year: fecha.year,
    month: fecha.month,
    day: fecha.day,
    hour: 0,
    minute: 0,
    second: 0,
    millisecond: 0,
    microsecond: 0,
    nanosecond: 0,
  })
  const fin = Temporal.ZonedDateTime.from({
    timeZone: zonaSegura,
    year: siguiente.year,
    month: siguiente.month,
    day: siguiente.day,
    hour: 0,
    minute: 0,
    second: 0,
    millisecond: 0,
    microsecond: 0,
    nanosecond: 0,
  })

  return {
    inicioMs: inicio.toInstant().epochMilliseconds,
    finMs: fin.toInstant().epochMilliseconds,
  }
}

export function calificaMisionRepaso(ejerciciosRespondidos: number, promedio: number): boolean {
  return (
    ejerciciosRespondidos >= PUNTOS_PROTECCION.minEjerciciosRepaso &&
    promedio >= PUNTOS_PROTECCION.promedioMinimoRepaso
  )
}

export function calificaMisionMeta(xpDelDia: number, metaDiariaMinutos: number): boolean {
  return xpDelDia >= metaDiariaMinutos * XP_POR_MINUTO_META
}

export function calificaMisionConstancia(diasConPracticaSemana: number): boolean {
  return diasConPracticaSemana >= PUNTOS_PROTECCION.diasConstanciaSemanal
}

export interface ContextoMisiones {
  fecha: Temporal.PlainDate
  esCierreLeccion: boolean
  repaso?: { respondidos: number; promedio: number }
  esReto: boolean
  xpDelDia: number
  metaDiariaMinutos: number
  diasConPracticaSemana: number
}

export function misionesCumplidas(contexto: ContextoMisiones): CandidataMision[] {
  const cumplidas = new Set<IdMisionProteccion>()

  if (contexto.esCierreLeccion) {
    cumplidas.add('leccion')
  }

  if (
    contexto.repaso &&
    calificaMisionRepaso(contexto.repaso.respondidos, contexto.repaso.promedio)
  ) {
    cumplidas.add('repaso')
  }

  if (calificaMisionMeta(contexto.xpDelDia, contexto.metaDiariaMinutos)) {
    cumplidas.add('meta')
  }

  if (contexto.esReto) {
    cumplidas.add('reto')
  }

  if (calificaMisionConstancia(contexto.diasConPracticaSemana)) {
    cumplidas.add('constancia')
  }

  return MISIONES_PROTECCION.filter((mision) => cumplidas.has(mision.id)).map((mision) => ({
    id: mision.id,
    clave: claveMisionPara(mision.id, contexto.fecha),
    puntos: mision.puntos,
    motivo: MOTIVOS_MISION[mision.id],
  }))
}

export function construirMisionesConEstado(
  clavesCompletadas: ReadonlySet<string>,
  fecha: Temporal.PlainDate,
): ResumenMisiones {
  const misiones = MISIONES_PROTECCION.map((mision) => ({
    ...mision,
    completada: clavesCompletadas.has(claveMisionPara(mision.id, fecha)),
  }))

  return {
    misiones,
    proximaMision: misiones.find((mision) => !mision.completada) ?? null,
  }
}

export function contarDiasProtegidosEntre(
  ultima: Temporal.PlainDate,
  hoy: Temporal.PlainDate,
  finesProtegidos: readonly RangoFinDeSemanaProtegido[],
): number {
  const dias = new Set<string>()

  for (const fin of finesProtegidos) {
    for (const fecha of [fin.sabado, fin.domingo]) {
      if (dias.has(fecha)) {
        continue
      }

      const dia = parsearFechaLocal(fecha)

      if (!dia) {
        continue
      }

      const posteriorAUltima = Temporal.PlainDate.compare(dia, ultima) > 0
      const anteriorAHoy = Temporal.PlainDate.compare(dia, hoy) < 0

      if (posteriorAUltima && anteriorAHoy) {
        dias.add(fecha)
      }
    }
  }

  return dias.size
}

export function calcularDiferenciaEfectiva(
  ultima: Temporal.PlainDate,
  hoy: Temporal.PlainDate,
  finesProtegidos: readonly RangoFinDeSemanaProtegido[] = [],
): number {
  const diasNaturales = ultima.until(hoy).days
  const protegidos = contarDiasProtegidosEntre(ultima, hoy, finesProtegidos)
  return Math.max(diasNaturales - protegidos, 0)
}

export function calcularRachaAlPracticar(
  previo: EstadoRachaPrevio,
  hoy: Temporal.PlainDate,
  finesProtegidos: readonly RangoFinDeSemanaProtegido[] = [],
): ResultadoRacha {
  let racha = 1
  let congeladas = previo.congeladas
  let congeladaUsada = false

  if (previo.ultimaFecha) {
    const ultima = Temporal.PlainDate.from(previo.ultimaFecha)
    const diferencia = calcularDiferenciaEfectiva(ultima, hoy, finesProtegidos)

    if (diferencia === 0) {
      racha = previo.racha
    } else if (diferencia === 1) {
      racha = previo.racha + 1
    } else {
      const necesarias = diferencia - 1

      if (congeladas >= necesarias) {
        congeladas -= necesarias
        racha = previo.racha
        congeladaUsada = true
      }
    }
  }

  return { racha, congeladas, congeladaUsada }
}

export function validarSabadoCanje(valor: string, hoy: Temporal.PlainDate): ValidacionSabadoCanje {
  const sabado = parsearFechaLocal(valor)

  if (!sabado) {
    return { valida: false, motivo: 'formato' }
  }

  if (sabado.dayOfWeek !== 6) {
    return { valida: false, motivo: 'no-es-sabado' }
  }

  if (sabado.toString() !== proximoSabadoCanje(hoy).toString()) {
    return { valida: false, motivo: 'no-es-proximo-sabado' }
  }

  return { valida: true, sabado, domingo: domingoDeSabado(sabado) }
}

export function calcularProgresoCanje(
  puntos: number,
  costo: number = COSTO_FIN_DE_SEMANA,
): ProgresoCanje {
  const saldo = Math.max(0, puntos)
  const faltan = Math.max(costo - saldo, 0)

  return {
    porcentaje: Math.min(100, Math.floor((saldo / costo) * 100)),
    faltan,
    alcanza: saldo >= costo,
  }
}
