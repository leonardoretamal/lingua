export class ErrorConfiguracionIa extends Error {
  readonly variables: string[]

  constructor(variables: string[]) {
    super(`Faltan variables de entorno de IA: ${variables.join(', ')}`)
    this.name = 'ErrorConfiguracionIa'
    this.variables = variables
  }
}

export const MENSAJE_PROVEEDORES_IA = 'El servicio de IA no está disponible. Intenta de nuevo.'

// El constructor conserva el detalle por proveedor para los logs del servidor.
// mensajeSeguro es el unico texto pensado para el cliente: corto, en espanol y
// sin nombres de proveedores ni trazas.
export class ErrorProveedoresIa extends Error {
  readonly mensajeSeguro = MENSAJE_PROVEEDORES_IA

  constructor(motivo: string) {
    super(motivo)
    this.name = 'ErrorProveedoresIa'
  }
}
