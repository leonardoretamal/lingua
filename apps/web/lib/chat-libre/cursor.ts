export interface CursorChatDecodificado {
  fecha: Date
  id: string
}

const PATRON_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function codificarCursorChat(fecha: Date, id: string): string {
  return Buffer.from(`${fecha.toISOString()}|${id}`, 'utf8').toString('base64url')
}

export function decodificarCursorChat(cursor: string): CursorChatDecodificado | null {
  try {
    const texto = Buffer.from(cursor, 'base64url').toString('utf8')
    const separador = texto.indexOf('|')

    if (separador <= 0) {
      return null
    }

    const fechaTexto = texto.slice(0, separador)
    const id = texto.slice(separador + 1)
    const fecha = new Date(fechaTexto)

    if (Number.isNaN(fecha.getTime()) || !PATRON_UUID.test(id)) {
      return null
    }

    return { fecha, id }
  } catch {
    return null
  }
}
