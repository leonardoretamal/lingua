'use client'

import { useEffect } from 'react'

import { iniciarSincronizacionProgreso } from '@/lib/cola-offline'

// Reenvia los progresos guardados sin conexion al abrir la app y cada vez que
// el navegador recupera la red. No renderiza nada.
export function SincronizarProgreso() {
  useEffect(() => iniciarSincronizacionProgreso(), [])

  return null
}
