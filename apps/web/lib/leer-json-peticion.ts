import { NextResponse } from 'next/server'

export type LecturaJsonPeticion =
  { ok: true; datos: unknown } | { ok: false; respuesta: NextResponse }

// Convierte un cuerpo JSON malformado en 400 en lugar de dejar que el
// SyntaxError llegue al manejador generico como 500.
export async function leerJsonPeticion(peticion: Request): Promise<LecturaJsonPeticion> {
  try {
    return { ok: true, datos: await peticion.json() }
  } catch {
    return {
      ok: false,
      respuesta: NextResponse.json({ error: 'Datos inválidos' }, { status: 400 }),
    }
  }
}
