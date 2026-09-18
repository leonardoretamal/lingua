import { variableIaDisponible } from '@/lib/entorno'
import { obtenerUsuarioXp } from '@/lib/panel'
import { obtenerSesion } from '@/lib/sesion'

import { PanelProveedores, type EstadoIntegraciones } from '@/components/ajustes/panel-proveedores'
import { PreferenciasEstudio } from '@/components/ajustes/preferencias-estudio'

export default async function PaginaAjustes() {
  const sesion = await obtenerSesion()
  const preferencias = sesion
    ? await obtenerUsuarioXp(sesion.user.id)
    : { metaDiariaMinutos: 5, modoGramaticaProfunda: false }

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
      <PanelProveedores integraciones={integraciones} />
    </div>
  )
}
