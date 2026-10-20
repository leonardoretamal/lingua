import { EstadoCarga } from '@lingua/ui/components/estado-carga'

export default function CargandoRepasoRegla() {
  return (
    <div className="flex min-h-dvh items-center justify-center px-6">
      <EstadoCarga
        titulo="Preparando el repaso"
        descripcion="Cargando los ejercicios de la regla."
      />
    </div>
  )
}
