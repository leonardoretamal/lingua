const MENSAJES: Record<string, string> = {
  'Invalid email or password': 'Correo o contraseña incorrectos',
  'User already exists': 'Ya existe una cuenta con ese correo',
  'Password too short': 'La contraseña debe tener al menos 8 caracteres',
  'Invalid email': 'Ingresa un correo válido',
}

export function traducirErrorAutenticacion(mensaje: string): string {
  return MENSAJES[mensaje] ?? 'No se pudo completar la operación. Inténtalo de nuevo'
}
