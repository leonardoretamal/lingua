import type { CodigoIdioma } from '@lingua/types'

export interface ColoresIdioma {
  principal: string
  claro: string
  tenue: string
  contraste: string
}

export interface Idioma {
  codigo: CodigoIdioma
  nombre: string
  nombreNativo: string
  fuente: string
  colores: ColoresIdioma
  disponible: boolean
}

export const IDIOMAS: Record<CodigoIdioma, Idioma> = {
  es: {
    codigo: 'es',
    nombre: 'Español',
    nombreNativo: 'Español',
    fuente: 'Inter',
    colores: {
      principal: '#3B82F6',
      claro: '#60A5FA',
      tenue: 'rgba(59, 130, 246, 0.12)',
      contraste: '#FFFFFF',
    },
    disponible: true,
  },
  ko: {
    codigo: 'ko',
    nombre: 'Coreano',
    nombreNativo: '한국어',
    fuente: 'Noto Sans KR',
    colores: {
      principal: '#10B981',
      claro: '#34D399',
      tenue: 'rgba(16, 185, 129, 0.12)',
      contraste: '#FFFFFF',
    },
    disponible: true,
  },
  ja: {
    codigo: 'ja',
    nombre: 'Japonés',
    nombreNativo: '日本語',
    fuente: 'Noto Sans JP',
    colores: {
      principal: '#8B5CF6',
      claro: '#A78BFA',
      tenue: 'rgba(139, 92, 246, 0.12)',
      contraste: '#FFFFFF',
    },
    disponible: false,
  },
  pt: {
    codigo: 'pt',
    nombre: 'Portugués',
    nombreNativo: 'Português',
    fuente: 'Inter',
    colores: {
      principal: '#F97316',
      claro: '#FB923C',
      tenue: 'rgba(249, 115, 22, 0.12)',
      contraste: '#FFFFFF',
    },
    disponible: false,
  },
}

export const IDIOMA_INTERFAZ: CodigoIdioma = 'es'

export const IDIOMA_OBJETIVO_POR_DEFECTO: CodigoIdioma = 'ko'

export function obtenerIdioma(codigo: CodigoIdioma): Idioma {
  return IDIOMAS[codigo]
}
