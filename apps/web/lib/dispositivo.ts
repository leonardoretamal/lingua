export function describirDispositivo(agente: string | null | undefined): string {
  if (!agente) {
    return 'Dispositivo desconocido'
  }

  if (/android/i.test(agente)) {
    return 'Android'
  }

  if (/iphone|ipad|ios/i.test(agente)) {
    return 'iPhone o iPad'
  }

  if (/windows/i.test(agente)) {
    return 'Windows'
  }

  if (/mac os|macintosh/i.test(agente)) {
    return 'Mac'
  }

  if (/linux/i.test(agente)) {
    return 'Linux'
  }

  return 'Navegador'
}
