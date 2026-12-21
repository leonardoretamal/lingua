// Precalienta las rutas principales del servidor de desarrollo para no pagar la
// compilacion en frio de Next en cada verificacion. Se ejecuta con el dev ya
// arrancado:
//
//   pnpm --filter @lingua/web dev:precalentar
//
// Golpea cada ruta con reintentos hasta que responde o se agota el presupuesto
// por ruta; un fallo no corta el resto, solo se reporta.

const BASE = process.env.PRECALENTAR_URL ?? 'http://localhost:3000'
const PRESUPUESTO_RUTA_MS = Number(process.env.PRECALENTAR_TIMEOUT_MS ?? 120_000)

const RUTAS = [
  '/',
  '/iniciar-sesion',
  '/registro',
  '/panel',
  '/estadisticas',
  '/gramatica',
  '/repasos',
  '/diario',
  '/audio',
  '/reto',
  '/llamada',
  '/ajustes',
  '/alfabeto',
  '/numeros',
  '/lecciones/alfabeto-1-vocales',
]

for (const ruta of RUTAS) {
  const url = `${BASE}${ruta}`
  const inicio = Date.now()
  let estado = 'FALLA'

  while (Date.now() - inicio < PRESUPUESTO_RUTA_MS) {
    try {
      const respuesta = await fetch(url, {
        redirect: 'manual',
        signal: AbortSignal.timeout(60_000),
      })
      estado = String(respuesta.status)
      break
    } catch {
      await new Promise((resolver) => setTimeout(resolver, 1000))
    }
  }

  const segundos = Math.round((Date.now() - inicio) / 1000)
  console.log(`${estado === 'FALLA' ? 'FALLA' : estado.padEnd(5)} ${ruta} (${segundos}s)`)
}

console.log('Precalentado terminado.')
