import { pluginReact } from '@rsbuild/plugin-react'
import { defineConfig } from '@rstest/core'

export default defineConfig({
  globals: true,
  pool: 'threads',
  isolate: false,
  testEnvironment: 'node',
  include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
  exclude: ['node_modules/**', 'dist/**', '**/*.d.ts'],
  setupFiles: ['./tests/setup-dom.ts'],
  plugins: [pluginReact()],
  coverage: {
    provider: 'v8',
    include: ['src/**/*.ts'],
    reporters: ['text', 'json', 'html', 'json-summary'],
    reportsDirectory: './coverage',
  },
  resolve: {
    alias: {
      '@visactor/vbi-react/components': './src/components/index.ts',
      '@visactor/vbi-react': './src/index.ts',
    },
  },
})
