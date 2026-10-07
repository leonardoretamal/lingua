import { FondoMesh } from '@lingua/ui/components/fondo-mesh'
import { Grano } from '@lingua/ui/components/grano'

export function FondoApp() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-background"
    >
      <FondoMesh className="absolute inset-0" />
      <Grano className="opacity-[0.04]" />
    </div>
  )
}
