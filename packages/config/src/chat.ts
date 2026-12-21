// Limites del chat con IA. Los valores viven aqui para que UI y servidor usen
// exactamente los mismos numeros.

export const CHAT_LIMITES = {
  mensajesDiariosGratuito: 50,
  maxCaracteresMensaje: 2000,
  maxMensajesHistorial: 40,
  maxMensajesEnviadosAlModelo: 20,
  maxTokensSalida: 1200,
  umbralAvisoContexto: 0.8,
} as const

// XP que otorga la primera practica profunda aprobada de cada regla.
export const XP_PRACTICA_PROFUNDA = 20
