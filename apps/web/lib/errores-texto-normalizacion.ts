export interface FilaErrorTexto {
  texto: string
  veces: number
}

// La misma frase escrita con espacios distintos o con mayusculas en latin es
// el mismo error. La normalizacion define la restriccion unica (persona, texto)
// y no toca el hangul, que no cambia con NFKC ni con toLowerCase.
export function normalizarTextoError(texto: string): string {
  return texto.normalize('NFKC').replace(/\s+/gu, ' ').trim().toLowerCase()
}

// Agrupa las respuestas falladas de un envio. Repetir la misma frase dentro del
// mismo reto suma en `veces` en lugar de insertar dos filas que chocarian con la
// restriccion unica.
export function construirFilasErrorTexto(
  respuestas: { texto: string; correcto: boolean }[],
): FilaErrorTexto[] {
  const porTexto = new Map<string, number>()

  for (const respuesta of respuestas) {
    if (respuesta.correcto) {
      continue
    }

    const normalizado = normalizarTextoError(respuesta.texto)

    if (normalizado.length === 0) {
      continue
    }

    porTexto.set(normalizado, (porTexto.get(normalizado) ?? 0) + 1)
  }

  return [...porTexto.entries()].map(([texto, veces]) => ({ texto, veces }))
}
