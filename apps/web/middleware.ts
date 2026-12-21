import { getSessionCookie } from 'better-auth/cookies'
import { NextResponse, type NextRequest } from 'next/server'

const RUTAS_PROTEGIDAS = [
  '/panel',
  '/lecciones',
  '/repasos',
  '/diario',
  '/audio',
  '/reto',
  '/llamada',
  '/chat',
]

export function middleware(peticion: NextRequest) {
  const tieneSesion = Boolean(getSessionCookie(peticion))
  const { pathname } = peticion.nextUrl

  const esRutaProtegida = RUTAS_PROTEGIDAS.some((ruta) => pathname.startsWith(ruta))

  if (esRutaProtegida && !tieneSesion) {
    const url = new URL('/iniciar-sesion', peticion.url)
    url.searchParams.set('destino', pathname)
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/panel/:path*',
    '/lecciones/:path*',
    '/repasos/:path*',
    '/diario/:path*',
    '/audio/:path*',
    '/reto/:path*',
    '/llamada/:path*',
    '/chat/:path*',
  ],
}
