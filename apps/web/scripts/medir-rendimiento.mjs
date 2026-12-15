import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

const RAIZ = process.cwd()
const NEXT = join(RAIZ, 'apps/web/.next')
const URL_POR_DEFECTO = 'http://localhost:3000/'
const PRESUPUESTO_BUNDLE = 350 * 1024
const PRESUPUESTO_LCP_MS = 2500
const PRESUPUESTO_INP_MS = 200
const PRESUPUESTO_CLS = 0.1
const PUNTAJE_PERFORMANCE_MINIMO = 90

const argumentos = new Set(process.argv.slice(2))
const soloBundle = argumentos.has('--solo-bundle')
const soloLighthouse = argumentos.has('--solo-lighthouse')
const medirBundle = !soloLighthouse
const medirLighthouse = !soloBundle

function medirBundleInicial() {
  const manifiesto = join(NEXT, 'app-build-manifest.json')

  if (!existsSync(join(NEXT, 'BUILD_ID'))) {
    throw new Error(
      'No hay build de producción de Next (falta apps/web/.next/BUILD_ID). Genera el build con pnpm build o mediante el gancho pre-push antes de medir el bundle.',
    )
  }

  if (!existsSync(manifiesto)) {
    throw new Error(
      'No existe apps/web/.next/app-build-manifest.json. Genera el build antes de medir el bundle.',
    )
  }

  const datos = JSON.parse(readFileSync(manifiesto, 'utf8'))
  const paginas = datos.pages ?? {}
  let paginaMasPesada = null

  for (const [pagina, archivos] of Object.entries(paginas)) {
    const unicos = [...new Set(archivos)]
    let bytes = 0

    for (const archivo of unicos) {
      const ruta = join(NEXT, archivo)
      if (!existsSync(ruta)) {
        throw new Error(`Falta el archivo del build: ${ruta}`)
      }
      bytes += gzipSync(readFileSync(ruta)).length
    }

    if (!paginaMasPesada || bytes > paginaMasPesada.bytes) {
      paginaMasPesada = { pagina, bytes }
    }
  }

  if (!paginaMasPesada) {
    throw new Error('El manifiesto del build no tiene páginas para medir.')
  }

  const kib = (paginaMasPesada.bytes / 1024).toFixed(1)
  const limiteKib = (PRESUPUESTO_BUNDLE / 1024).toFixed(0)
  console.log(
    `Bundle inicial: la ruta más pesada es ${paginaMasPesada.pagina} con ${kib} KiB gzip (límite ${limiteKib} KiB).`,
  )

  if (paginaMasPesada.bytes > PRESUPUESTO_BUNDLE) {
    throw new Error(`El bundle inicial supera el presupuesto: ${kib} KiB > ${limiteKib} KiB.`)
  }
}

function comprobarUrlLocal(url) {
  const destino = new URL(url)
  const local =
    destino.hostname === 'localhost' ||
    destino.hostname === '127.0.0.1' ||
    destino.hostname === '::1'

  if (!local) {
    throw new Error(
      'La medición solo permite URLs locales. No se ejecuta Lighthouse contra producción ni hosts remotos.',
    )
  }
}

async function comprobarServidor(url) {
  try {
    const respuesta = await fetch(url, { signal: AbortSignal.timeout(5000) })
    if (!respuesta.ok) {
      throw new Error(`HTTP ${respuesta.status}`)
    }
  } catch (error) {
    throw new Error(
      `No responde ${url}. Levanta la app con pnpm dev o define PERF_URL con una URL local. Causa: ${error instanceof Error ? error.message : String(error)}`,
    )
  }
}

function medirConLighthouse() {
  return (async () => {
    const url = process.env.PERF_URL ?? URL_POR_DEFECTO
    comprobarUrlLocal(url)
    await comprobarServidor(url)

    const lhBin = process.env.LIGHTHOUSE_BIN ?? join(RAIZ, 'node_modules/.bin/lighthouse')
    if (!existsSync(lhBin)) {
      throw new Error('No está instalado Lighthouse. Ejecuta pnpm install antes de medir.')
    }

    const temporal = mkdtempSync(join(tmpdir(), 'lingua-lighthouse-'))
    const salida = join(temporal, 'reporte.json')
    const chromePath =
      process.env.CHROME_PATH ??
      ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((ruta) =>
        existsSync(ruta),
      )

    try {
      const resultado = spawnSync(
        lhBin,
        [
          url,
          '--only-categories=performance',
          '--output=json',
          `--output-path=${salida}`,
          '--chrome-flags=--headless=new --no-sandbox --disable-gpu',
          '--quiet',
        ],
        {
          encoding: 'utf8',
          timeout: 180000,
          env: {
            ...process.env,
            ...(chromePath ? { CHROME_PATH: chromePath } : {}),
            TMPDIR: '/tmp',
            TEMP: '/tmp',
            TMP: '/tmp',
          },
        },
      )

      if (resultado.status !== 0) {
        throw new Error(
          `Lighthouse falló (código ${resultado.status ?? 'desconocido'}). ${resultado.stderr ?? ''}`.trim(),
        )
      }

      const reporte = JSON.parse(readFileSync(salida, 'utf8'))
      const puntaje = Math.round((reporte.categories?.performance?.score ?? 0) * 100)
      const lcp = reporte.audits?.['largest-contentful-paint']?.numericValue
      const cls = reporte.audits?.['cumulative-layout-shift']?.numericValue
      const inp = reporte.audits?.['interaction-to-next-paint']?.numericValue

      console.log(
        `Lighthouse performance (${url}): ${puntaje} (mínimo ${PUNTAJE_PERFORMANCE_MINIMO}).`,
      )

      const fallos = []
      if (puntaje < PUNTAJE_PERFORMANCE_MINIMO)
        fallos.push(`performance ${puntaje} < ${PUNTAJE_PERFORMANCE_MINIMO}`)
      if (typeof lcp !== 'number' || lcp > PRESUPUESTO_LCP_MS)
        fallos.push(`LCP ${lcp ?? 'sin dato'} ms > ${PRESUPUESTO_LCP_MS} ms`)
      if (typeof cls !== 'number' || cls > PRESUPUESTO_CLS)
        fallos.push(`CLS ${cls ?? 'sin dato'} > ${PRESUPUESTO_CLS}`)

      if (typeof inp === 'number') {
        console.log(`INP: ${Math.round(inp)} ms (máximo ${PRESUPUESTO_INP_MS} ms).`)
        if (inp > PRESUPUESTO_INP_MS)
          fallos.push(`INP ${Math.round(inp)} ms > ${PRESUPUESTO_INP_MS} ms`)
      } else {
        console.log(
          'INP: Lighthouse de laboratorio no entrega este campo; se valida con datos de campo cuando existan.',
        )
      }

      console.log(
        `LCP: ${Math.round(lcp ?? 0)} ms (máximo ${PRESUPUESTO_LCP_MS} ms). CLS: ${typeof cls === 'number' ? cls.toFixed(3) : 'sin dato'} (máximo ${PRESUPUESTO_CLS}).`,
      )

      if (fallos.length > 0) {
        throw new Error(`Presupuesto de rendimiento incumplido: ${fallos.join('; ')}.`)
      }
    } finally {
      rmSync(temporal, { recursive: true, force: true })
    }
  })()
}

try {
  if (medirBundle) medirBundleInicial()
  if (medirLighthouse) await medirConLighthouse()
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exit(1)
}
