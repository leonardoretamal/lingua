import { FondoMesh } from '@lingua/ui/components/fondo-mesh'
import { Grano } from '@lingua/ui/components/grano'
import { PatronCoreano } from '@lingua/ui/components/patron-coreano'
import { Revelar } from '@lingua/ui/components/revelar'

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
      <Revelar>
        <section className="relative overflow-hidden rounded-3xl border border-border/60 bg-linear-to-br from-primary/12 via-card to-accent/40 p-6 shadow-flotante sm:p-7">
          <FondoMesh className="z-0" />
          <Grano />
          <PatronCoreano className="pointer-events-none absolute -top-10 -right-10 z-0 size-48 text-primary opacity-[0.06]" />
          <div className="relative z-10 flex flex-col gap-1.5">
            <span className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
              Tu cuenta
            </span>
            <h1 className="font-display text-3xl leading-tight font-semibold tracking-tight text-balance">
              Ajustes
            </h1>
            <p className="max-w-xl text-sm text-muted-foreground">
              Preferencias de estudio y estado de los proveedores de IA y de voz.
            </p>
          </div>
        </section>
      </Revelar>
      <Revelar retraso={0.06}>
        <PreferenciasEstudio
          metaDiariaMinutos={preferencias.metaDiariaMinutos}
          modoGramaticaProfunda={preferencias.modoGramaticaProfunda}
        />
      </Revelar>
      {notificacionesPushActivas ? (
        <Revelar retraso={0.12}>
          <PreferenciasRecordatorio
            clavePublica={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ''}
            habilitadoInicial={preferencias.recordatorioHabilitado && suscripcionesPush > 0}
            horaInicial={preferencias.recordatorioHora}
            zonaInicial={preferencias.recordatorioZona}
          />
        </Revelar>
      ) : null}
      <Revelar retraso={0.18}>
        <PanelProveedores integraciones={integraciones} />
      </Revelar>
    </div>
  )
}
