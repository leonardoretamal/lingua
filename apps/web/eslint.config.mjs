import { FlatCompat } from '@eslint/eslintrc'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const directorioActual = dirname(fileURLToPath(import.meta.url))

const compat = new FlatCompat({
  baseDirectory: directorioActual,
})

const configuracionEslint = [
  {
    ignores: ['.next/**', 'node_modules/**', 'next-env.d.ts', 'public/**'],
  },
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
]

export default configuracionEslint
