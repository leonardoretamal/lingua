// Presupuesto total de la cascada de IA y cupo compartido de proveedores.

import {
  PRESUPUESTO_TOTAL_MS,
  calcularCorteIntento,
  debeDescansarProveedor,
} from '../../../lib/ia/limite.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

describir('Corte por intento con presupuesto total')

comprobarIgual(PRESUPUESTO_TOTAL_MS, 30000, 'el presupuesto por defecto es de 30 segundos')
comprobarIgual(
  calcularCorteIntento(PRESUPUESTO_TOTAL_MS, 8000),
  8000,
  'sin gasto previo manda el corte del proveedor',
)
comprobarIgual(
  calcularCorteIntento(4000, 8000),
  4000,
  'si queda menos presupuesto que el corte del proveedor, manda el restante',
)
comprobarIgual(
  calcularCorteIntento(12000, 25000),
  12000,
  'un proveedor lento tampoco pasa del presupuesto restante',
)
comprobarIgual(calcularCorteIntento(200, 8000), null, 'con menos de 500 ms se corta la cascada')
comprobarIgual(calcularCorteIntento(0, 8000), null, 'sin presupuesto no se intenta otro proveedor')
comprobarIgual(calcularCorteIntento(-3000, 8000), null, 'un restante negativo también corta')
comprobarIgual(calcularCorteIntento(500, 8000), 500, 'el mínimo exacto todavía se intenta')
comprobarIgual(calcularCorteIntento(499, 8000), null, 'un milisegundo bajo el mínimo corta')

describir('Cupo compartido: descanso del proveedor')

comprobarIgual(
  debeDescansarProveedor(0, 35),
  false,
  'sin llamadas recientes el proveedor está libre',
)
comprobarIgual(debeDescansarProveedor(34, 35), false, 'por debajo del tope sigue disponible')
comprobarIgual(debeDescansarProveedor(35, 35), true, 'en el tope exacto descansa')
comprobarIgual(debeDescansarProveedor(36, 35), true, 'por encima del tope descansa')
comprobar(
  debeDescansarProveedor(40, 35),
  'al llegar a la cuota real de NVIDIA (40 rpm) el proveedor ya descansó',
)
