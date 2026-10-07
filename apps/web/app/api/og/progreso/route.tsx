import { ImageResponse } from 'next/og'

import { obtenerEstadisticas } from '@/lib/progreso'
import { obtenerSesion } from '@/lib/sesion'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Paleta de marca en HEX: es el único lugar del proyecto donde se permiten HEX,
// porque ImageResponse genera una imagen y no puede leer los tokens CSS de la app.
const CREMA = '#FBF7F0'
const CREMA_PROFUNDA = '#F5EDDF'
const SUPERFICIE = '#FFFFFF'
const BORDE = '#E9DFD1'
const ESPRESSO = '#2B211A'
const APAGADO = '#756658'
const TERRACOTA = '#C2410C'
const PERIWINKLE = '#6D5AE6'
const ESMERALDA = '#047857'
const AMBAR = '#B45309'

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
      acento: TERRACOTA,
    },
    { etiqueta: 'XP total', valor: String(estadisticas.totalXp), acento: PERIWINKLE },
    { etiqueta: 'Nivel', valor: String(estadisticas.nivel), acento: ESMERALDA },
    {
      etiqueta: 'Lecciones',
      valor: String(estadisticas.leccionesCompletadas),
      acento: AMBAR,
    },
  ]

  const logrosDesbloqueados = estadisticas.logros.filter((logro) => logro.desbloqueado).length
  const nombre = sesion.user.name?.trim() || 'estudiante'

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        position: 'relative',
        overflow: 'hidden',
        padding: '56px',
        fontFamily: 'sans-serif',
        backgroundImage: `linear-gradient(135deg, ${CREMA} 0%, ${CREMA_PROFUNDA} 100%)`,
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: '-130px',
          right: '-90px',
          width: '380px',
          height: '380px',
          borderRadius: '9999px',
          background: 'rgba(194, 65, 12, 0.10)',
          display: 'flex',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: '-150px',
          left: '-70px',
          width: '340px',
          height: '340px',
          borderRadius: '9999px',
          background: 'rgba(109, 90, 230, 0.09)',
          display: 'flex',
        }}
      />

      <div
        style={{
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '16px' }}>
          <div
            style={{
              display: 'flex',
              width: '60px',
              height: '60px',
              borderRadius: '18px',
              backgroundColor: TERRACOTA,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg width="40" height="40" viewBox="0 0 32 32">
              <path
                d="M8.5 5h15a4.5 4.5 0 0 1 4.5 4.5v8a4.5 4.5 0 0 1-4.5 4.5h-6.2l-4.4 4.1a1 1 0 0 1-1.7-.7V22H8.5A4.5 4.5 0 0 1 4 17.5v-8A4.5 4.5 0 0 1 8.5 5Z"
                fill="#FFFFFF"
              />
              <path
                d="M13 9.5V17.5h6"
                fill="none"
                stroke={TERRACOTA}
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <span style={{ fontSize: '36px', fontWeight: 800, color: ESPRESSO }}>Lingua</span>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            padding: '12px 26px',
            borderRadius: '9999px',
            backgroundColor: SUPERFICIE,
            border: `2px solid ${BORDE}`,
          }}
        >
          <span style={{ fontSize: '24px', fontWeight: 600, color: APAGADO }}>
            Aprendiendo coreano
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <span
          style={{ fontSize: '62px', fontWeight: 800, color: ESPRESSO, lineHeight: 1.1 }}
        >{`Mi progreso, ${nombre}`}</span>
        <span style={{ fontSize: '30px', color: APAGADO }}>Coreano desde cero hasta avanzado</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'row', gap: '20px' }}>
        {metricas.map((metrica) => (
          <div
            key={metrica.etiqueta}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              flex: 1,
              padding: '28px',
              borderRadius: '26px',
              backgroundColor: SUPERFICIE,
              border: `2px solid ${BORDE}`,
            }}
          >
            <div
              style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '10px' }}
            >
              <div
                style={{
                  display: 'flex',
                  width: '14px',
                  height: '14px',
                  borderRadius: '4px',
                  backgroundColor: metrica.acento,
                }}
              />
              <span style={{ fontSize: '25px', color: APAGADO }}>{metrica.etiqueta}</span>
            </div>
            <span style={{ fontSize: '58px', fontWeight: 800, color: metrica.acento }}>
              {metrica.valor}
            </span>
          </div>
        ))}
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span style={{ fontSize: '25px', color: APAGADO }}>
          {`Logros: ${logrosDesbloqueados} de ${estadisticas.logros.length}`}
        </span>
        <span style={{ fontSize: '25px', fontWeight: 700, color: TERRACOTA }}>
          Aprende coreano con Lingua
        </span>
      </div>
    </div>,
    { width: 1200, height: 630 },
  )
}
