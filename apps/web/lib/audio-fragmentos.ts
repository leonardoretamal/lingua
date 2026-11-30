const LIMITE_FRAGMENTO = 80

// Chrome corta las locuciones de mas de 15 s sin disparar `end`, y en coreano
// eso ocurre alrededor de 200 letras. Hablar por fragmentos cortos evita el
// corte sin cambiar el progreso, que sigue midiendose por frase.
export function dividirFraseEnFragmentos(texto: string, limite = LIMITE_FRAGMENTO): string[] {
  const limpio = texto.replace(/\s+/g, ' ').trim()

  if (!limpio) {
    return []
  }

  const piezas = limpio
    .split(/(?<=[.!?。！？;；])\s*/u)
    .map((pieza) => pieza.trim())
    .filter((pieza) => pieza.length > 0)

  const fragmentos: string[] = []

  for (const pieza of piezas) {
    if (pieza.length <= limite) {
      fragmentos.push(pieza)
      continue
    }

    let actual = ''

    for (const palabra of pieza.split(' ')) {
      const candidato = actual ? `${actual} ${palabra}` : palabra

      if (actual && candidato.length > limite) {
        fragmentos.push(actual)
        actual = palabra
        continue
      }

      actual = candidato
    }

    if (actual) {
      fragmentos.push(actual)
    }
  }

  return fragmentos
}
