// Contrato del progreso: valor enviado, recálculo local y resumen validado.

import {
  esquemaRespuestaProgreso,
  esquemaSolicitudProgreso,
  esquemaValorEjercicio,
} from '../../../lib/progreso-esquemas.ts'
import { corregirEjercicio } from '../../../lib/correctores.ts'
import { pruebaNivelAprobada, validarConjuntoCompleto } from '../../../lib/progreso-integridad.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

const UUID_OPCION = '11111111-1111-4111-8111-111111111111'
const UUID_ORDEN = '22222222-2222-4222-8222-222222222222'

const ejercicios = [
  { tipo: 'leer-elegir', payload: { indiceCorrecto: 1, opciones: ['agua', 'manzana'] } },
  { tipo: 'ordenar-palabras', payload: { oracionCorrecta: '저는 밥을 먹어요' } },
]

const valores = [
  { ejercicioId: UUID_OPCION, valor: { tipo: 'opcion', indice: 1 } },
  {
    ejercicioId: UUID_ORDEN,
    valor: { tipo: 'orden', palabras: ['저는', '밥을', '먹어요'] },
  },
]

describir('Solicitud de progreso de lección')

const solicitud = { modo: 'leccion', leccionSlug: 'basico-1', resultados: valores }

comprobar(
  esquemaSolicitudProgreso.safeParse(solicitud).success,
  'una lección con dos ejercicios locales pasa el contrato',
)
comprobar(
  !esquemaSolicitudProgreso.safeParse({ ...solicitud, resultados: [] }).success,
  'una lección sin resultados se rechaza',
)
comprobar(
  !esquemaSolicitudProgreso.safeParse({
    ...solicitud,
    resultados: Array.from({ length: 51 }, () => valores[0]),
  }).success,
  'una lección con más de 50 resultados se rechaza',
)
comprobar(
  !esquemaSolicitudProgreso.safeParse({
    ...solicitud,
    resultados: [{ ejercicioId: UUID_OPCION, valor: { tipo: 'opcion', indice: -1 } }],
  }).success,
  'un índice de opción negativo se rechaza',
)
comprobar(
  !esquemaSolicitudProgreso.safeParse({
    ...solicitud,
    resultados: [{ ejercicioId: UUID_OPCION, puntaje: 101, correcto: true }],
  }).success,
  'un puntaje de IA mayor a 100 se rechaza',
)
comprobar(
  esquemaSolicitudProgreso.safeParse({
    modo: 'repaso',
    resultados: [valores[0]],
  }).success,
  'una sesión de repaso con un resultado pasa el contrato',
)
comprobar(
  esquemaSolicitudProgreso.safeParse({
    modo: 'chat',
    leccionSlug: 'cafe-1',
    verificacionId: '00000000-0000-4000-8000-000000000001',
  }).success,
  'el cierre de chat con la verificación del servidor pasa el contrato',
)
comprobar(
  !esquemaSolicitudProgreso.safeParse({
    modo: 'chat',
    leccionSlug: 'cafe-1',
    puntaje: 100,
  }).success,
  'el cierre de chat ya no acepta un puntaje inventado por el cliente',
)
comprobar(
  !esquemaSolicitudProgreso.safeParse({ modo: 'chat', leccionSlug: 'cafe-1', verificacionId: 'x' })
    .success,
  'el cierre de chat rechaza una verificación que no es UUID',
)
comprobar(
  esquemaSolicitudProgreso.safeParse({
    modo: 'llamada',
    leccionSlug: 'cafe-1',
    verificacionId: '00000000-0000-4000-8000-000000000001',
  }).success,
  'el cierre de llamada con la verificación del servidor pasa el contrato',
)

describir('Recálculo del progreso y cierre')

const recalculados = ejercicios.map((ejercicio, indice) =>
  corregirEjercicio(ejercicio, valores[indice].valor),
)
const promedio = Math.round(
  recalculados.reduce((suma, resultado) => suma + resultado.puntaje, 0) / recalculados.length,
)

comprobarIgual(promedio, 100, 'los dos ejercicios locales recalculados promedian 100')
comprobarIgual(
  recalculados.filter((resultado) => resultado.correcto).length,
  2,
  'los dos ejercicios recalculados quedan correctos',
)
comprobar(
  validarConjuntoCompleto(
    [UUID_OPCION, UUID_ORDEN],
    valores.map((valor) => valor.ejercicioId),
  ),
  'los identificadores enviados son exactamente los de la lección',
)
comprobar(pruebaNivelAprobada('estandar', promedio), 'el promedio calculado aprueba la lección')

describir('Resumen de progreso')

comprobar(
  esquemaRespuestaProgreso.safeParse({
    resumen: {
      xpGanado: 20,
      xpTotal: 120,
      nivel: 2,
      racha: 3,
      tarjetasActualizadas: 0,
      logros: [{ slug: 'primera-leccion', nombre: 'Primera lección', descripcion: null }],
    },
  }).success,
  'el resumen de progreso con un logro pasa el contrato',
)
comprobar(
  !esquemaRespuestaProgreso.safeParse({
    resumen: {
      xpGanado: 20,
      xpTotal: 120,
      nivel: 2,
      racha: 3,
      tarjetasActualizadas: 0,
    },
  }).success,
  'un resumen sin la lista de logros se rechaza',
)

describir('Valores de ejercicio')

comprobar(
  esquemaValorEjercicio.safeParse({
    tipo: 'pares',
    coincidencias: [UUID_OPCION],
    intentosFallidos: 0,
  }).success,
  'un valor de emparejar con cero intentos pasa el contrato',
)
comprobar(
  !esquemaValorEjercicio.safeParse({
    tipo: 'pares',
    coincidencias: [],
    intentosFallidos: -1,
  }).success,
  'un valor de emparejar con intentos negativos se rechaza',
)
comprobar(
  esquemaValorEjercicio.safeParse({ tipo: 'highlighter', seleccion: [] }).success,
  'un highlighter sin selección es un valor válido',
)
comprobar(
  esquemaValorEjercicio.safeParse({
    tipo: 'verdadero-falso',
    respuestas: [{ id: UUID_OPCION, valor: true }],
  }).success,
  'un valor de verdadero o falso pasa el contrato',
)
comprobar(
  !esquemaValorEjercicio.safeParse({ tipo: 'texto', texto: 'a'.repeat(501) }).success,
  'un texto de más de 500 caracteres se rechaza',
)
