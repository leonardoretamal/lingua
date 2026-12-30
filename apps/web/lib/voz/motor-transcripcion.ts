// Motor de transcripción que está escuchando y su texto visible. La etiqueta
// nombra siempre el motor real: TinyASR en el dispositivo o el respaldo.

export type MotorTranscripcion = 'tinyasr' | 'respaldo-en-linea' | 'voz-del-navegador'

export type ClaveDescripcionMotor =
  'tinyasr' | 'preparando' | 'respaldo-en-linea' | 'voz-del-navegador'

export interface DescripcionMotorTranscripcion {
  motor: MotorTranscripcion
  clave: ClaveDescripcionMotor
  texto: string
  etiquetaAccesible: string
  cargando: boolean
  porcentaje: number | null
}

export interface EntradaMotorTranscripcion {
  motor: MotorTranscripcion | null
  cargando?: boolean
  progreso?: number | null
}

export const MOTOR_TINYASR: MotorTranscripcion = 'tinyasr'
export const MOTOR_RESPALDO_EN_LINEA: MotorTranscripcion = 'respaldo-en-linea'
export const MOTOR_VOZ_DEL_NAVEGADOR: MotorTranscripcion = 'voz-del-navegador'

export function motorInicial(tinyAsrSoportado: boolean): MotorTranscripcion {
  return tinyAsrSoportado ? MOTOR_TINYASR : MOTOR_RESPALDO_EN_LINEA
}

export function esMotorTranscripcion(valor: unknown): valor is MotorTranscripcion {
  return (
    valor === MOTOR_TINYASR ||
    valor === MOTOR_RESPALDO_EN_LINEA ||
    valor === MOTOR_VOZ_DEL_NAVEGADOR
  )
}

export function motorTrasRespaldo(resultado: 'api' | 'navegador'): MotorTranscripcion {
  return resultado === 'api' ? MOTOR_RESPALDO_EN_LINEA : MOTOR_VOZ_DEL_NAVEGADOR
}

export function porcentajeProgreso(progreso: number | null | undefined): number | null {
  if (typeof progreso !== 'number' || !Number.isFinite(progreso)) {
    return null
  }

  return Math.round(Math.min(1, Math.max(0, progreso)) * 100)
}

export function describirMotorTranscripcion(
  entrada: EntradaMotorTranscripcion,
): DescripcionMotorTranscripcion | null {
  const { motor } = entrada

  if (!motor) {
    return null
  }

  if (motor === MOTOR_TINYASR) {
    if (entrada.cargando === true) {
      const porcentaje = porcentajeProgreso(entrada.progreso)
      const texto =
        porcentaje === null ? 'Preparando TinyASR...' : `Preparando TinyASR... ${porcentaje}%`

      return {
        motor,
        clave: 'preparando',
        texto,
        etiquetaAccesible: `Motor de transcripción: ${texto}`,
        cargando: true,
        porcentaje,
      }
    }

    return {
      motor,
      clave: 'tinyasr',
      texto: 'TinyASR (en el dispositivo)',
      etiquetaAccesible: 'Motor de transcripción: TinyASR en el dispositivo',
      cargando: false,
      porcentaje: null,
    }
  }

  if (motor === MOTOR_RESPALDO_EN_LINEA) {
    return {
      motor,
      clave: 'respaldo-en-linea',
      texto: 'Respaldo en línea',
      etiquetaAccesible: 'Motor de transcripción: respaldo en línea',
      cargando: false,
      porcentaje: null,
    }
  }

  return {
    motor,
    clave: 'voz-del-navegador',
    texto: 'Voz del navegador',
    etiquetaAccesible: 'Motor de transcripción: voz del navegador',
    cargando: false,
    porcentaje: null,
  }
}
