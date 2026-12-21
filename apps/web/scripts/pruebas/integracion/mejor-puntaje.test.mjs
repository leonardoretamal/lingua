// Contrato del mejor puntaje por lección y de los esquemas de progreso que lo
// rodean. Repetir una lección nunca baja la nota guardada ni otorga XP extra.

import { mejorPuntaje } from '../../../lib/progreso-puntaje.ts'
import { esquemaResultadoProgreso, esquemaResumenProgreso } from '../../../lib/progreso-esquemas.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

const UUID = '11111111-1111-4111-8111-111111111111'

describir('Mejor puntaje por lección')

comprobarIgual(mejorPuntaje(70, 88), 88, 'un puntaje mayor reemplaza al anterior')
comprobarIgual(mejorPuntaje(90, 70), 90, 'un puntaje menor no baja la nota guardada')
comprobarIgual(mejorPuntaje(80, 80), 80, 'un empate conserva el mismo puntaje')
comprobarIgual(mejorPuntaje(0, 0), 0, 'cero contra cero queda en cero')
comprobarIgual(mejorPuntaje(null, 88), 88, 'sin puntaje previo se usa el nuevo')
comprobarIgual(mejorPuntaje(undefined, 75), 75, 'con previo undefined se usa el nuevo')
comprobarIgual(mejorPuntaje(Number.NaN, 60), 60, 'un previo NaN se considera inválido')
comprobarIgual(mejorPuntaje(-5, 60), 60, 'un previo negativo se considera inválido')
comprobarIgual(mejorPuntaje(150, 60), 60, 'un previo mayor a 100 se considera inválido')

describir('Límites del nuevo puntaje')

comprobarIgual(mejorPuntaje(80, 120), 100, 'el nuevo puntaje se acota a 100')
comprobarIgual(mejorPuntaje(80, -20), 80, 'un nuevo negativo no baja la nota previa')
comprobarIgual(mejorPuntaje(null, 120), 100, 'sin previo el nuevo también se acota a 100')
comprobarIgual(mejorPuntaje(null, -20), 0, 'sin previo un nuevo negativo queda en 0')
comprobarIgual(mejorPuntaje(null, Number.NaN), 0, 'un nuevo NaN queda en 0')
comprobarIgual(mejorPuntaje(88.6, 70), 89, 'el previo se redondea a entero')
comprobarIgual(mejorPuntaje(70, 88.6), 89, 'el nuevo se redondea a entero')

describir('Contrato de resultados y resumen de progreso')

comprobar(
  esquemaResultadoProgreso.safeParse({
    ejercicioId: UUID,
    puntaje: 60,
    correcto: false,
  }).success,
  'un resultado fallado con puntaje pasa el contrato',
)
comprobar(
  !esquemaResultadoProgreso.safeParse({
    ejercicioId: UUID,
    puntaje: 101,
    correcto: false,
  }).success,
  'un resultado con puntaje mayor a 100 se rechaza',
)
comprobar(
  esquemaResumenProgreso.safeParse({
    xpGanado: 0,
    xpTotal: 120,
    nivel: 2,
    racha: 3,
    tarjetasActualizadas: 0,
    logros: [],
  }).success,
  'repetir una lección puede devolver un resumen sin XP ganado',
)
comprobar(
  !esquemaResumenProgreso.safeParse({
    xpGanado: 0,
    xpTotal: 120,
    nivel: 2,
    racha: 3,
    tarjetasActualizadas: 0,
  }).success,
  'un resumen sin logros se rechaza',
)
