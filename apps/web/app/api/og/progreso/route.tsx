import { ImageResponse } from 'next/og'

import { obtenerEstadisticas } from '@/lib/progreso'
import { obtenerSesion } from '@/lib/sesion'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return new Response('Necesitas iniciar sesión', { status: 401 })
  }

  const estadisticas = await obtenerEstadisticas(sesion.user.id)

  const metricas = [
    {
      etiqueta: 'Racha',
      valor: `${estadisticas.racha} ${estadisticas.racha === 1 ? 'día' : 'días'}`,
    },
    { etiqueta: 'XP total', valor: String(estadisticas.totalXp) },
    { etiqueta: 'Nivel', valor: String(estadisticas.nivel) },
    { etiqueta: 'Lecciones', valor: String(estadisticas.leccionesCompletadas) },
  ]

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        backgroundColor: '#F7FBF8',
        padding: '64px',
        fontFamily: 'sans-serif',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <span style={{ fontSize: 40, fontWeight: 700, color: '#15803D' }}>Lingua</span>
        <span style={{ fontSize: 64, fontWeight: 700, color: '#0F172A' }}>
          {`Mi progreso, ${sesion.user.name}`}
        </span>
        <span style={{ fontSize: 30, color: '#475569' }}>Aprendiendo coreano desde cero</span>
      </div>
      <div style={{ display: 'flex', gap: '24px' }}>
        {metricas.map((metrica) => (
          <div
            key={metrica.etiqueta}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              flex: 1,
              padding: '28px',
              borderRadius: '24px',
              backgroundColor: '#FFFFFF',
              border: '2px solid #D1E7DD',
            }}
          >
            <span style={{ fontSize: 26, color: '#475569' }}>{metrica.etiqueta}</span>
            <span style={{ fontSize: 56, fontWeight: 700, color: '#15803D' }}>{metrica.valor}</span>
          </div>
        ))}
      </div>
      <span style={{ fontSize: 26, color: '#475569' }}>
        {`Logros: ${estadisticas.logros.filter((logro) => logro.desbloqueado).length} de ${estadisticas.logros.length}`}
      </span>
    </div>,
    { width: 1200, height: 630 },
  )
}
