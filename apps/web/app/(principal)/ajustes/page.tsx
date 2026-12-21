import type { Metadata } from 'next'
import { and, desc, eq, gt } from 'drizzle-orm'
import { Revelar } from '@lingua/ui/components/revelar'
import { sessions } from '@lingua/db'

import { obtenerBaseDeDatos } from '@/lib/base-de-datos'
import { DIAS_ESTUDIO_POR_DEFECTO } from '@/lib/dias-estudio'
import { isFeatureEnabled } from '@/lib/feature-flags'
import { variableIaDisponible } from '@/lib/entorno'
import { describirDispositivo } from '@/lib/dispositivo'
import { obtenerUsuarioXp, obtenerResumenProteccionRacha } from '@/lib/panel'
import { contarSuscripciones } from '@/lib/push'
import { obtenerSesion } from '@/lib/sesion'

import { PanelProveedores, type EstadoIntegraciones } from '@/components/ajustes/panel-proveedores'
import { Perfil } from '@/components/ajustes/perfil'
import { PlanEstudio } from '@/components/ajustes/plan-estudio'
import { PreferenciasEstudio } from '@/components/ajustes/preferencias-estudio'
import { PreferenciasRecordatorio } from '@/components/ajustes/preferencias-recordatorio'
import { Privacidad } from '@/components/ajustes/privacidad'
import { Seguridad } from '@/components/ajustes/seguridad'
import { Sesiones, type SesionListada } from '@/components/ajustes/sesiones'
import { SeccionRachaAjustes } from '@/components/racha/seccion-racha-ajustes'

export const metadata: Metadata = {
  title: 'Ajustes',
}

const SECCIONES = [
  { id: 'perfil', etiqueta: 'Perfil' },
  { id: 'seguridad', etiqueta: 'Seguridad' },
  { id: 'sesiones', etiqueta: 'Sesiones' },
  { id: 'notificaciones', etiqueta: 'Notificaciones' },
  { id: 'estudio', etiqueta: 'Estudio' },
  { id: 'racha', etiqueta: 'Racha' },
  { id: 'privacidad', etiqueta: 'Privacidad' },
]

export default async function PaginaAjustes() {
  const sesion = await obtenerSesion()
  const preferencias = sesion
    ? await obtenerUsuarioXp(sesion.user.id)
    : {
        metaDiariaMinutos: 5,
        diasEstudio: DIAS_ESTUDIO_POR_DEFECTO,
        minutosSesion: 10,
        modoGramaticaProfunda: false,
        recordatorioHabilitado: true,
        recordatorioHora: 9,
        recordatorioZona: 'America/Lima',
      }
  const notificacionesPushActivas = await isFeatureEnabled('notificaciones-push')
  const banderaProfunda = await isFeatureEnabled('gramatica-profunda')
  const suscripcionesPush = sesion ? await contarSuscripciones(sesion.user.id) : 0
  const resumenProteccion = sesion ? await obtenerResumenProteccionRacha(sesion.user.id) : null

  const sesionesCrudas = sesion
    ? await obtenerBaseDeDatos()
        .select({
          id: sessions.id,
          createdAt: sessions.createdAt,
          userAgent: sessions.userAgent,
        })
        .from(sessions)
        .where(and(eq(sessions.userId, sesion.user.id), gt(sessions.expiresAt, new Date())))
        .orderBy(desc(sessions.createdAt))
        .limit(50)
    : []
  const sesiones: SesionListada[] = sesionesCrudas.map((item) => {
    const creada =
      item.createdAt instanceof Date && !Number.isNaN(item.createdAt.getTime())
        ? item.createdAt.toISOString()
        : null

    return {
      creada,
      dispositivo: describirDispositivo(item.userAgent),
      actual: item.id === sesion?.session.id,
    }
  })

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
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold tracking-wide text-primary uppercase">
            Tu cuenta
          </span>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Ajustes</h1>
          <p className="text-sm text-muted-foreground">
            Perfil, seguridad, sesiones, notificaciones, preferencias de estudio y privacidad.
          </p>
        </div>
      </Revelar>
      <Revelar retraso={0.04}>
        <nav aria-label="Secciones de ajustes" className="flex flex-wrap gap-2">
          {SECCIONES.map((seccion) => (
            <a
              key={seccion.id}
              href={`#${seccion.id}`}
              className="rounded-full border border-border px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-ring/40 hover:text-foreground"
            >
              {seccion.etiqueta}
            </a>
          ))}
        </nav>
      </Revelar>
      {sesion ? (
        <Revelar retraso={0.06}>
          <Perfil nombre={sesion.user.name} correo={sesion.user.email} />
        </Revelar>
      ) : null}
      <Revelar retraso={0.08}>
        <Seguridad />
      </Revelar>
      <Revelar retraso={0.1}>
        <Sesiones sesiones={sesiones} />
      </Revelar>
      {notificacionesPushActivas ? (
        <div id="notificaciones" className="scroll-mt-6">
          <Revelar retraso={0.12}>
            <PreferenciasRecordatorio
              clavePublica={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ''}
              habilitadoInicial={preferencias.recordatorioHabilitado && suscripcionesPush > 0}
              horaInicial={preferencias.recordatorioHora}
              zonaInicial={preferencias.recordatorioZona}
            />
          </Revelar>
        </div>
      ) : null}
      <div id="estudio" className="flex scroll-mt-6 flex-col gap-6">
        <Revelar retraso={0.14}>
          <PreferenciasEstudio
            metaDiariaMinutos={preferencias.metaDiariaMinutos}
            modoGramaticaProfunda={preferencias.modoGramaticaProfunda}
            banderaProfunda={banderaProfunda}
          />
        </Revelar>
        <PlanEstudio
          diasEstudio={preferencias.diasEstudio}
          minutosSesion={preferencias.minutosSesion}
        />
      </div>
      {resumenProteccion ? (
        <div id="racha" className="scroll-mt-6">
          <Revelar retraso={0.15}>
            <SeccionRachaAjustes resumen={resumenProteccion} />
          </Revelar>
        </div>
      ) : null}
      <Revelar retraso={0.16}>
        <PanelProveedores integraciones={integraciones} />
      </Revelar>
      <Revelar retraso={0.18}>
        <Privacidad />
      </Revelar>
    </div>
  )
}
