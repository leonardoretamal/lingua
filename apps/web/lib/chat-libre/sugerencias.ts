import type { ContextoChatLibrePrompt } from './prompts'
import type { SugerenciasChatLibre } from './esquemas'

interface EntradaDificultades {
  erroresPendientes: ContextoChatLibrePrompt['erroresPendientes']
  vocabularioDebil: string[]
  unidadTitulo: string
  leccionTitulo: string
  temas: string[]
  temasPasados: ContextoChatLibrePrompt['temasPasados']
}

const MAX_SUGERENCIAS = 6

function textoDeContexto(entrada: EntradaDificultades): string {
  const pasados = entrada.temasPasados.flatMap((pasado) => pasado.temas)
  const errores = entrada.erroresPendientes.map((error) => error.descripcion)

  return [
    entrada.unidadTitulo,
    entrada.leccionTitulo,
    ...entrada.temas,
    ...pasados,
    ...errores,
    ...entrada.vocabularioDebil,
  ]
    .join(' ')
    .toLocaleLowerCase('es')
}

export function detectarDificultadesChat(entrada: EntradaDificultades): string[] {
  const texto = textoDeContexto(entrada)
  const dificultades: string[] = []

  const agregar = (clave: string, patron: RegExp) => {
    if (patron.test(texto)) {
      dificultades.push(clave)
    }
  }

  agregar('hora', /hora|reloj|tiempo|fecha|dia|día|semana|시|시간|분|날짜|요일/)
  agregar('numeros', /numero|número|cifra|precio|dinero|contador|원|숫자|개/)
  agregar('expresiones', /expresi[oó]n|saludo|frase|conversaci[oó]n|presentaci[oó]n|인사|표현/)
  agregar('hablar', /hablar|pronunciaci[oó]n|audio|escuchar|llamada|말하|발음/)
  agregar('gramatica', /gram[aá]tica|part[ií]cula|verbo|conjugaci[oó]n|oraci[oó]n|regla|문법|조사/)

  if (entrada.vocabularioDebil.length > 0) {
    dificultades.push('vocabulario')
  }

  if (entrada.erroresPendientes.length > 0 && !dificultades.includes('gramatica')) {
    dificultades.push('gramatica')
  }

  if (dificultades.length === 0) {
    dificultades.push('vocabulario')
  }

  return [...new Set(dificultades)]
}

function recortarTexto(texto: string, maximo: number): string {
  const limpio = texto.replace(/\s+/g, ' ').trim()
  return limpio.length <= maximo ? limpio : `${limpio.slice(0, maximo - 3).trimEnd()}...`
}

export function obtenerSugerenciasDeterministas(
  contexto: ContextoChatLibrePrompt,
): SugerenciasChatLibre {
  const dificultades = detectarDificultadesChat(contexto)
  const leccion = recortarTexto(contexto.leccionTitulo, 60)
  const candidatas: string[] = []

  const agregar = (texto: string) => {
    const limpio = texto.replace(/\s+/g, ' ').trim()

    if (limpio.length > 0 && !candidatas.includes(limpio)) {
      candidatas.push(limpio)
    }
  }

  if (dificultades.includes('hora')) {
    agregar('¿Cómo digo la hora y la fecha en coreano?')
  }

  if (dificultades.includes('numeros')) {
    agregar('¿Me das un ejemplo con números en coreano?')
  }

  if (dificultades.includes('expresiones')) {
    agregar('¿Qué expresiones útiles puedo usar en una conversación diaria?')
  }

  if (dificultades.includes('hablar')) {
    agregar('Dame una frase corta para practicar hablar en coreano.')
  }

  if (dificultades.includes('gramatica')) {
    agregar(`¿Me explicas con un ejemplo la gramática de "${leccion}"?`)
  }

  const palabraDebil = contexto.vocabularioDebil[0]

  if (palabraDebil) {
    agregar(`¿Cómo uso "${recortarTexto(palabraDebil, 40)}" en una oración?`)
  }

  const primerError = contexto.erroresPendientes[0]

  if (primerError) {
    agregar(`Quiero repasar este error: ${recortarTexto(primerError.descripcion, 70)}`)
  }

  if (dificultades.includes('gramatica')) {
    agregar('¿Qué es el modo Gramática profunda?')
  } else {
    agregar('¿Cómo funciona la racha y el congelamiento de racha?')
  }

  agregar(`¿Me das un ejemplo con el tema de "${leccion}"?`)

  const ultimoPasado = contexto.temasPasados[contexto.temasPasados.length - 1]
  const temaPasado = ultimoPasado?.temas[ultimoPasado.temas.length - 1]

  if (temaPasado) {
    agregar(`¿Me haces una pregunta usando lo que ya vi en "${recortarTexto(temaPasado, 60)}"?`)
  }

  agregar('¿Cómo practico con el modo audio?')
  agregar('¿Cómo funciona la racha y el congelamiento de racha?')
  agregar('¿Qué es el modo Gramática profunda?')

  if (contexto.nivelCefr === 'A0') {
    agregar('¿Me enseñas una palabra básica en hangul con su pronunciación?')
  }

  let placeholder = 'Escribe tu pregunta sobre coreano o sobre Lingua'

  if (dificultades.includes('hora')) {
    placeholder = 'Pregúntame cómo decir la hora o la fecha en coreano'
  } else if (dificultades.includes('expresiones')) {
    placeholder = 'Pide una expresión útil para una conversación diaria'
  } else if (dificultades.includes('hablar')) {
    placeholder = 'Pide una frase corta para practicar hablar en coreano'
  } else if (dificultades.includes('gramatica')) {
    placeholder = `Pregunta por la gramática de "${leccion}"`
  } else if (contexto.nivelCefr === 'A0') {
    placeholder = 'Pregunta por una palabra o letra en hangul'
  }

  return {
    sugerencias: candidatas.slice(0, MAX_SUGERENCIAS),
    placeholder: recortarTexto(placeholder, 120),
  }
}
