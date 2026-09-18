'use client'

import { Button } from '@lingua/ui/components/button'
import { Input } from '@lingua/ui/components/input'
import { EyeIcon, EyeOffIcon } from 'lucide-react'
import { useState, type ComponentProps } from 'react'

interface PropsCampoContrasena extends Omit<ComponentProps<'input'>, 'type'> {
  etiquetaMostrar?: string
  etiquetaOcultar?: string
}

export function CampoContrasena({
  etiquetaMostrar = 'Mostrar contraseña',
  etiquetaOcultar = 'Ocultar contraseña',
  ...props
}: PropsCampoContrasena) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="relative">
      <Input type={visible ? 'text' : 'password'} className="pr-10" {...props} />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={visible ? etiquetaOcultar : etiquetaMostrar}
        aria-pressed={visible}
        onClick={() => setVisible((actual) => !actual)}
        className="absolute inset-y-0 right-0 h-full w-9 rounded-l-none text-muted-foreground hover:text-foreground"
      >
        {visible ? (
          <EyeOffIcon className="size-4" aria-hidden="true" />
        ) : (
          <EyeIcon className="size-4" aria-hidden="true" />
        )}
      </Button>
    </div>
  )
}
