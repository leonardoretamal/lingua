// Casos de prueba de la comparación de pronunciación.
//
// Documentan, con palabras reales de las lecciones, qué transcripciones deben
// aprobarse y cuáles no. El script `scripts/verificar-pronunciacion.mjs` los
// ejecuta con Node sin dependencias nuevas:
//
//   pnpm --filter @lingua/web test:pronunciacion
//
// La columna `nota` explica por qué cada variante se acepta o se rechaza.

export type VeredictoPronunciacion = 'correcto' | 'incorrecto'

export interface CasoPronunciacion {
  objetivo: string
  transcripcion: string
  esperado: VeredictoPronunciacion
  nota: string
}

export const CASOS_PRONUNCIACION: CasoPronunciacion[] = [
  {
    objetivo: '우유',
    transcripcion: '우유',
    esperado: 'correcto',
    nota: 'Transcripción exacta de la palabra del reporte (leche).',
  },
  {
    objetivo: '우유',
    transcripcion: '유유',
    esperado: 'correcto',
    nota: 'El reconocimiento repite la segunda sílaba: variante razonable.',
  },
  {
    objetivo: '안녕하세요',
    transcripcion: '안녕하세요',
    esperado: 'correcto',
    nota: 'Transcripción exacta de una frase completa.',
  },
  {
    objetivo: '안녕하세요',
    transcripcion: '안녕하세여',
    esperado: 'correcto',
    nota: 'Confusión entre ㅕ y ㅖ, que suenan igual en el coreano moderno.',
  },
  {
    objetivo: '학교',
    transcripcion: '학꾜',
    esperado: 'correcto',
    nota: 'Confusión entre la consonante simple ㄱ y la tensa ㄲ.',
  },
  {
    objetivo: '감사합니다',
    transcripcion: '감사합니다',
    esperado: 'correcto',
    nota: 'Transcripción exacta de una frase con batchim.',
  },
  {
    objetivo: '서울',
    transcripcion: '서울',
    esperado: 'correcto',
    nota: 'Transcripción exacta de una palabra con coda líquida.',
  },
  {
    objetivo: '어머니',
    transcripcion: '어머니',
    esperado: 'correcto',
    nota: 'Transcripción exacta de una palabra de tres sílabas abiertas.',
  },
  {
    objetivo: '김치',
    transcripcion: '김치',
    esperado: 'correcto',
    nota: 'Transcripción exacta de una palabra con consonante aspirada.',
  },
  {
    objetivo: '좋아요',
    transcripcion: '조아요',
    esperado: 'correcto',
    nota: 'El ㅎ de coda se debilita y no se pronuncia: variante válida.',
  },
  {
    objetivo: '우유',
    transcripcion: '오잇',
    esperado: 'incorrecto',
    nota: 'Caso del issue: el reconocimiento devolvió una palabra sin relación.',
  },
  {
    objetivo: '우유',
    transcripcion: '오이',
    esperado: 'incorrecto',
    nota: 'Otra palabra real pero distinta (pepino): no debe aprobarse.',
  },
  {
    objetivo: '우유',
    transcripcion: '우산',
    esperado: 'incorrecto',
    nota: 'Frontera: comparte la primera sílaba pero el resto no coincide.',
  },
  {
    objetivo: '안녕하세요',
    transcripcion: '감사합니다',
    esperado: 'incorrecto',
    nota: 'Otra frase de cortesía, sin relación con el objetivo.',
  },
  {
    objetivo: '학교',
    transcripcion: '집',
    esperado: 'incorrecto',
    nota: 'Palabra sin relación (casa).',
  },
  {
    objetivo: '물',
    transcripcion: '물론',
    esperado: 'incorrecto',
    nota: 'Contiene la palabra objetivo pero agrega sílabas: no debe aprobarse.',
  },
]
