import { NextResponse } from 'next/server'

import { withErrorHandler } from '@/lib/with-error-handler'

export const GET = withErrorHandler(async () => {
  return NextResponse.json({ estado: 'ok' })
})
