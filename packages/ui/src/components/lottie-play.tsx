'use client'

import { lazy, Suspense, useState } from 'react'
import { cn } from 'cn'

const ComponenteLottie = lazy(async () => {
  const modulo = await import('lottie-react')
  return { default: modulo.Lottie }
})

interface PropsLottiePlay {
  src?: string | object
  loop?: boolean
  autoplay?: boolean
  velocidad?: number
  className?: string
}

export function LottiePlay({
  src,
  loop = true,
  autoplay = true,
  velocidad = 1,
  className,
}: PropsLottiePlay) {
  const [fallo, setFallo] = useState(false)

  if (!src || fallo) {
    return null
  }

  return (
    <Suspense
      fallback={
        <div aria-hidden="true" className={cn('animate-shimmer rounded-2xl bg-muted', className)} />
      }
    >
      <ComponenteLottie
        src={src}
        loop={loop}
        autoplay={autoplay}
        speed={velocidad}
        className={cn('block', className)}
        subscriptions={{ error: () => setFallo(true) }}
      />
    </Suspense>
  )
}
