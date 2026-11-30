// Contratos de preferencias y push, con los días normalizados del plan semanal.

import { serializarDiasEstudio, normalizarDiasEstudio } from '../../../lib/dias-estudio.ts'
import {
  esquemaDiasEstudio,
  esquemaRespuestaPreferenciasAmpliada,
  esquemaSolicitudPreferenciasAmpliada,
} from '../../../lib/preferencias-esquemas.ts'
import {
  esquemaSolicitudDesuscripcion,
  esquemaSolicitudPreferenciasRecordatorio,
  esquemaSolicitudSuscripcion,
  esquemaZonaHoraria,
} from '../../../lib/push-esquemas.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

describir('Solicitud de preferencias ampliada')

comprobar(
  esquemaSolicitudPreferenciasAmpliada.safeParse({}).success,
  'una solicitud vacía es válida porque todos los campos son opcionales',
)
comprobar(
  esquemaSolicitudPreferenciasAmpliada.safeParse({
    metaDiariaMinutos: 15,
    modoGramaticaProfunda: true,
    diasEstudio: [1, 3, 5],
    minutosSesion: 20,
  }).success,
  'una preferencia completa con 20 minutos de sesión pasa el contrato',
)
comprobar(
  !esquemaSolicitudPreferenciasAmpliada.safeParse({ diasEstudio: [1, 1] }).success,
  'dos días repetidos se rechazan',
)
comprobar(
  !esquemaSolicitudPreferenciasAmpliada.safeParse({ diasEstudio: [0, 1] }).success,
  'un día cero se rechaza',
)
comprobar(
  !esquemaSolicitudPreferenciasAmpliada.safeParse({ diasEstudio: [1, 2, 3, 4, 5, 6, 7, 1] })
    .success,
  'más de siete días se rechaza',
)
comprobar(
  !esquemaSolicitudPreferenciasAmpliada.safeParse({ minutosSesion: 7 }).success,
  'una duración de sesión que no existe se rechaza',
)
comprobar(
  !esquemaSolicitudPreferenciasAmpliada.safeParse({ metaDiariaMinutos: 20 }).success,
  'la meta diaria solo acepta 5, 10 o 15',
)

describir('Días de estudio entre normalización y esquema')

const diasCrudos = '5,1,1,9,abc'
const diasNormalizados = normalizarDiasEstudio(diasCrudos)
const diasParseados = esquemaDiasEstudio.safeParse(diasNormalizados)

comprobar(diasParseados.success, 'los días normalizados de una preferencia vieja pasan el esquema')
comprobarIgual(
  diasNormalizados,
  [1, 5],
  'la normalización limpia duplicados y valores fuera de rango',
)
comprobarIgual(
  serializarDiasEstudio(diasNormalizados),
  '1,5',
  'la serialización de los días normalizados es estable',
)

describir('Respuesta de preferencias ampliada')

comprobar(
  esquemaRespuestaPreferenciasAmpliada.safeParse({
    metaDiariaMinutos: 10,
    modoGramaticaProfunda: false,
    diasEstudio: [1, 2, 3, 4, 5, 6, 7],
    minutosSesion: 5,
  }).success,
  'una respuesta de preferencias completa pasa el contrato',
)
comprobar(
  !esquemaRespuestaPreferenciasAmpliada.safeParse({
    metaDiariaMinutos: 10,
    modoGramaticaProfunda: false,
    minutosSesion: 5,
  }).success,
  'una respuesta sin días de estudio se rechaza',
)

describir('Suscripción push')

const suscripcion = {
  suscripcion: {
    endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
    expirationTime: null,
    keys: { p256dh: 'clave', auth: 'secreto' },
  },
  hora: 8,
  zonaHoraria: 'America/La_Paz',
}

comprobar(
  esquemaSolicitudSuscripcion.safeParse(suscripcion).success,
  'una suscripción push realista pasa el contrato',
)
comprobar(
  esquemaSolicitudSuscripcion.safeParse({ ...suscripcion, hora: 0 }).success,
  'la hora 0 es válida para el recordatorio',
)
comprobar(
  esquemaSolicitudSuscripcion.safeParse({ ...suscripcion, hora: 23 }).success,
  'la hora 23 es válida para el recordatorio',
)
comprobar(
  !esquemaSolicitudSuscripcion.safeParse({ ...suscripcion, hora: 24 }).success,
  'la hora 24 se rechaza',
)
comprobar(
  !esquemaSolicitudSuscripcion.safeParse({
    ...suscripcion,
    zonaHoraria: 'Marte/Olimpo',
  }).success,
  'una zona horaria que Intl no reconoce se rechaza',
)
comprobar(
  !esquemaSolicitudSuscripcion.safeParse({
    ...suscripcion,
    suscripcion: { ...suscripcion.suscripcion, endpoint: 'no es una url' },
  }).success,
  'un endpoint que no es URL se rechaza',
)
comprobar(
  !esquemaSolicitudSuscripcion.safeParse({
    ...suscripcion,
    suscripcion: { ...suscripcion.suscripcion, keys: { p256dh: 'clave', auth: '' } },
  }).success,
  'una clave de suscripción vacía se rechaza',
)

describir('Recordatorio y baja')

comprobar(
  esquemaSolicitudPreferenciasRecordatorio.safeParse({
    habilitado: true,
    hora: 21,
    zonaHoraria: 'Europe/Madrid',
  }).success,
  'la preferencia del recordatorio con una zona válida pasa el contrato',
)
comprobar(
  !esquemaSolicitudPreferenciasRecordatorio.safeParse({
    habilitado: true,
    hora: 21,
    zonaHoraria: '',
  }).success,
  'una zona horaria vacía se rechaza',
)
comprobar(
  esquemaSolicitudDesuscripcion.safeParse({
    endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
  }).success,
  'la baja con un endpoint válido pasa el contrato',
)
comprobar(
  !esquemaSolicitudDesuscripcion.safeParse({ endpoint: '' }).success,
  'la baja sin endpoint se rechaza',
)
comprobar(
  !esquemaZonaHoraria.safeParse('America/NoExiste').success,
  'el esquema de zona horaria rechaza un identificador inventado',
)
