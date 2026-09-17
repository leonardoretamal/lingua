export class ErrorConfiguracionIa extends Error {
  readonly variables: string[]

  constructor(variables: string[]) {
    super(`Faltan variables de entorno de IA: ${variables.join(', ')}`)
    this.name = 'ErrorConfiguracionIa'
    this.variables = variables
  }
}

export class ErrorProveedoresIa extends Error {
  constructor(motivo: string) {
    super(motivo)
    this.name = 'ErrorProveedoresIa'
  }
}
