'use client'

import { Button } from '@lingua/ui/components/button'
import { ArrowLeftIcon } from 'lucide-react'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

export function BotonRetroceder() {
  const enrutador = useRouter()
  const ruta = usePathname()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    setVisible(window.history.length > 1 && ruta !== '/panel')
  }, [ruta])

  if (!visible) {
    return null
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="mb-2 min-h-11 w-fit rounded-full text-muted-foreground"
      onClick={() => enrutador.back()}
    >
      <ArrowLeftIcon aria-hidden="true" />
      Volver
    </Button>
  )
}
