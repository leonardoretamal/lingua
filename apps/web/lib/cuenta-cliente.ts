export interface RespuestaEliminarCuenta {
  eliminada: boolean
}

export interface RespuestaPerfil {
  nombre: string
}

async function leerError(respuesta: Response, porDefecto: string): Promise<Error> {
  if (respuesta.ok) {
    return new Error(porDefecto)
  }

  const datos = (await respuesta.json().catch(() => null)) as { error?: string } | null

  return new Error(datos?.error ?? porDefecto)
}

export async function actualizarPerfil(nombre: string): Promise<RespuestaPerfil> {
  const respuesta = await fetch('/api/cuenta/perfil', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nombre }),
  })

  if (!respuesta.ok) {
    throw await leerError(respuesta, 'No se pudo actualizar el perfil')
  }

  return (await respuesta.json()) as RespuestaPerfil
}

export async function eliminarCuenta(
  confirmacion: string,
  contrasena: string,
): Promise<RespuestaEliminarCuenta> {
  const respuesta = await fetch('/api/cuenta', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ confirmacion, contrasena }),
  })

  if (!respuesta.ok) {
    throw await leerError(respuesta, 'No se pudo eliminar la cuenta')
  }

  return (await respuesta.json()) as RespuestaEliminarCuenta
}
