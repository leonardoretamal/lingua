'use client'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lingua/ui/components/card'
import { Button } from '@lingua/ui/components/button'
import { CampoContrasena } from '@lingua/ui/components/campo-contrasena'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@lingua/ui/components/dialog'
import { Input } from '@lingua/ui/components/input'
import { Label } from '@lingua/ui/components/label'
import { ShieldAlertIcon, TrashIcon } from 'lucide-react'
import { useState } from 'react'

import { MensajeError } from '@/components/formularios/mensaje-error'
import { useAccionAsincrona } from '@/hooks/use-accion-asincrona'
import { eliminarCuenta } from '@/lib/cuenta-cliente'

const PALABRA = 'ELIMINAR'

async function limpiarNavegador() {
  try {
    sessionStorage.clear()

    for (const clave of Object.keys(localStorage)) {
      if (clave.startsWith('lingua:')) {
        localStorage.removeItem(clave)
      }
    }

    if ('caches' in window) {
      const claves = await caches.keys()
      await Promise.all(claves.map((clave) => caches.delete(clave)))
    }
  } catch {
    // Si el navegador bloquea el almacenamiento, la redirección sigue.
  }
}

export function Privacidad() {
  const [abierto, setAbierto] = useState(false)
  const [confirmacion, setConfirmacion] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [error, setError] = useState<string>()

  const { ejecutar, cargando } = useAccionAsincrona(async () => {
    setError(undefined)

    try {
      await eliminarCuenta(confirmacion, contrasena)
      await limpiarNavegador()
      window.location.assign('/')
    } catch (excepcion) {
      setError(excepcion instanceof Error ? excepcion.message : 'No se pudo eliminar la cuenta')
    }
  })

  return (
    <Card id="privacidad" variant="glass" className="scroll-mt-6 ring-0">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldAlertIcon className="size-4 text-destructive" aria-hidden="true" />
          Privacidad y cuenta
        </CardTitle>
        <CardDescription>Tus datos y la eliminación de la cuenta</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-sm text-muted-foreground">
          Lingua guarda tu progreso, tus repasos, tu diario y tus preferencias. No vende datos ni
          los comparte con terceros fuera de los proveedores de IA que corrigen tus respuestas.
        </p>
        <Dialog open={abierto} onOpenChange={setAbierto}>
          <DialogTrigger
            render={<Button variant="destructive" size="sm" className="w-fit rounded-full" />}
          >
            <TrashIcon aria-hidden="true" />
            Eliminar mi cuenta
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Eliminar la cuenta</DialogTitle>
              <DialogDescription>
                Se borran tu progreso, tus repasos, tu diario y tus preferencias. No se puede
                deshacer.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="confirmar-eliminar">Escribe {PALABRA} para confirmar</Label>
                <Input
                  id="confirmar-eliminar"
                  value={confirmacion}
                  onChange={(evento) => setConfirmacion(evento.target.value)}
                  autoComplete="off"
                  placeholder={PALABRA}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="clave-eliminar">Tu contraseña</Label>
                <CampoContrasena
                  id="clave-eliminar"
                  autoComplete="current-password"
                  value={contrasena}
                  onChange={(evento) => setContrasena(evento.target.value)}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'eliminar-error' : undefined}
                  className={error ? 'border-destructive' : undefined}
                />
                <MensajeError id="eliminar-error">{error}</MensajeError>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                className="rounded-full"
                onClick={() => setAbierto(false)}
                disabled={cargando}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="destructive"
                className="rounded-full"
                disabled={confirmacion !== PALABRA || contrasena.length === 0 || cargando}
                onClick={() => void ejecutar()}
              >
                {cargando ? 'Eliminando...' : 'Eliminar cuenta'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  )
}
