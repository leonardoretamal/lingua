import { getSessionCookie } from 'better-auth/cookies'
import { NextResponse, type NextRequest } from 'next/server'

const RUTAS_PROTEGIDAS = ['/panel']
const RUTAS_AUTENTICACION = ['/iniciar-sesion', '/registro']

export function middleware(peticion: NextRequest) {
  const tieneSesion = Boolean(getSessionCookie(peticion))
  const { pathname } = peticion.nextUrl

  const esRutaProtegida = RUTAS_PROTEGIDAS.some((ruta) => pathname.startsWith(ruta))
  const esRutaAutenticacion = RUTAS_AUTENTICACION.some((ruta) => pathname.startsWith(ruta))

  if (esRutaProtegida && !tieneSesion) {
    const url = new URL('/iniciar-sesion', peticion.url)
    url.searchParams.set('destino', pathname)
    return NextResponse.redirect(url)
  }

  if (esRutaAutenticacion && tieneSesion) {
    return NextResponse.redirect(new URL('/', peticion.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/panel/:path*', '/iniciar-sesion', '/registro'],
}
