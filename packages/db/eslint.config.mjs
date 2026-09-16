import tseslint from 'typescript-eslint'

export default tseslint.config(
  {
    ignores: ['node_modules/**', 'migrations/**', 'dist/**'],
  },
  ...tseslint.configs.recommended,
)
