import { cn } from '@lingua/ui/lib/utils'

interface PropsMensajeError {
  id?: string
  children?: string
  className?: string
}

export function MensajeError({ id, children, className }: PropsMensajeError) {
  if (!children) {
    return null
  }

  return (
    <p id={id} role="alert" className={cn('text-xs font-medium text-destructive', className)}>
      {children}
    </p>
  )
}
