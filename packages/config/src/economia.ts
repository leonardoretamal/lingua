// Puntos y costes de la proteccion de racha. Los valores de negocio viven
// aqui para que UI y servidor usen exactamente los mismos numeros.

export const PUNTOS_PROTECCION = {
  leccion: 10,
  repaso: 10,
  metaDiaria: 10,
  reto: 20,
  constanciaSemanal: 20,
  costoFinDeSemana: 40,
  minEjerciciosRepaso: 5,
  promedioMinimoRepaso: 60,
  diasConstanciaSemanal: 4,
} as const

export const MENSAJES_PROTECCION = {
  leccion: 'Lección completada',
  repaso: 'Repaso del día',
  metaDiaria: 'Meta diaria cumplida',
  reto: 'Reto semanal',
  constanciaSemanal: 'Constancia semanal',
  canje: 'Fin de semana protegido',
} as const
