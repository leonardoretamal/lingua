import { defaultCache } from '@serwist/next/worker'
import type { PrecacheEntry, SerwistGlobalConfig } from 'serwist'
import { BackgroundSyncPlugin, CacheFirst, ExpirationPlugin, NetworkOnly, Serwist } from 'serwist'

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined
  }
}

declare const self: ServiceWorkerGlobalScope

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    // El progreso lleva clave de idempotencia, asi que el service worker puede
    // reintentar el mismo POST sin duplicar XP ni tarjetas de repaso. Se limita
    // a esta ruta para no encolar auth ni llamadas de IA.
    {
      matcher: ({ sameOrigin, url, request }) =>
        sameOrigin && url.pathname === '/api/progreso' && request.method === 'POST',
      handler: new NetworkOnly({
        plugins: [new BackgroundSyncPlugin('lingua-progreso', { maxRetentionTime: 24 * 60 })],
      }),
    },
    {
      matcher: ({ url }) => url.pathname.startsWith('/api/'),
      handler: new NetworkOnly(),
    },
    {
      matcher: ({ sameOrigin, url }) =>
        sameOrigin && url.pathname.startsWith('/_next/static/media/'),
      handler: new CacheFirst({
        cacheName: 'static-media',
        plugins: [
          new ExpirationPlugin({
            maxEntries: 64,
            maxAgeSeconds: 30 * 24 * 60 * 60,
          }),
        ],
      }),
    },
    ...defaultCache,
  ],
  fallbacks: {
    entries: [
      {
        url: '/~offline',
        matcher: ({ request }) => request.destination === 'document',
      },
    ],
  },
})

serwist.addEventListeners()

interface CargaNotificacion {
  title?: string
  body?: string
  url?: string
}

self.addEventListener('push', (event) => {
  let carga: CargaNotificacion = {}

  if (event.data) {
    try {
      carga = event.data.json() as CargaNotificacion
    } catch {
      carga = { body: event.data.text() }
    }
  }

  const titulo = carga.title ?? 'Lingua'
  const opciones: NotificationOptions = {
    body: carga.body ?? 'Es hora de practicar coreano.',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    data: { url: carga.url ?? '/panel' },
  }

  event.waitUntil(self.registration.showNotification(titulo, opciones))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()

  const datos = event.notification.data as { url?: string } | undefined
  const destino = datos?.url ?? '/panel'

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ventanas) => {
      for (const ventana of ventanas) {
        if ('focus' in ventana && ventana.url.includes(self.location.origin)) {
          void ventana.focus()
          return ventana.navigate(destino)
        }
      }

      return self.clients.openWindow(destino)
    }),
  )
})
