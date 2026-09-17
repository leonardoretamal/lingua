import { variableIaDisponible } from '@/lib/entorno'

import { PanelProveedores, type EstadoIntegraciones } from '@/components/ajustes/panel-proveedores'

export default function PaginaAjustes() {
  const integraciones: EstadoIntegraciones = {
    deepseek: variableIaDisponible('AI_GATEWAY_API_KEY'),
    gemini: variableIaDisponible('GOOGLE_AI_API_KEY'),
    groq: variableIaDisponible('GROQ_API_KEY'),
    cohere: variableIaDisponible('COHERE_API_KEY'),
    tts: Boolean(process.env.VOICECAFE_TTS_URL),
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Ajustes</h1>
        <p className="text-sm text-muted-foreground">
          Estado de los proveedores de IA y de voz que usa Lingua.
        </p>
      </div>
      <PanelProveedores integraciones={integraciones} />
    </div>
  )
}
