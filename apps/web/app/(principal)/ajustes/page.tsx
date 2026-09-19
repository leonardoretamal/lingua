import { isFeatureEnabled } from '@/lib/feature-flags'
import { variableIaDisponible } from '@/lib/entorno'
import { obtenerUsuarioXp } from '@/lib/panel'
import { contarSuscripciones } from '@/lib/push'
import { obtenerSesion } from '@/lib/sesion'

import { PanelProveedores, type EstadoIntegraciones } from '@/components/ajustes/panel-proveedores'
import { PreferenciasEstudio } from '@/components/ajustes/preferencias-estudio'
import { PreferenciasRecordatorio } from '@/components/ajustes/preferencias-recordatorio'

export default async function PaginaAjustes() {
  const sesion = await obtenerSesion()
  const preferencias = sesion
    ? await obtenerUsuarioXp(sesion.user.id)
    : {
        metaDiariaMinutos: 5,
        modoGramaticaProfunda: false,
        recordatorioHabilitado: true,
        recordatorioHora: 9,
        recordatorioZona: 'America/Lima',
      }
  const notificacionesPushActivas = await isFeatureEnabled('notificaciones-push')
  const suscripcionesPush = sesion ? await contarSuscripciones(sesion.user.id) : 0

  const integraciones: EstadoIntegraciones = {
    nvidia: variableIaDisponible('NVIDIA_API_KEY'),
    gemini: variableIaDisponible('GOOGLE_AI_API_KEY'),
    groq: variableIaDisponible('GROQ_API_KEY'),
    ling: variableIaDisponible('AI_GATEWAY_API_KEY'),
    cohere: variableIaDisponible('COHERE_API_KEY'),
    tts: variableIaDisponible('GOOGLE_AI_API_KEY'),
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Ajustes</h1>
        <p className="text-sm text-muted-foreground">
          Preferencias de estudio y estado de los proveedores de IA y de voz.
        </p>
      </div>
      <PreferenciasEstudio
        metaDiariaMinutos={preferencias.metaDiariaMinutos}
        modoGramaticaProfunda={preferencias.modoGramaticaProfunda}
      />
      {notificacionesPushActivas ? (
        <PreferenciasRecordatorio
          clavePublica={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ''}
          habilitadoInicial={preferencias.recordatorioHabilitado && suscripcionesPush > 0}
          horaInicial={preferencias.recordatorioHora}
          zonaInicial={preferencias.recordatorioZona}
        />
      ) : null}
      <PanelProveedores integraciones={integraciones} />
    </div>
  )
}
