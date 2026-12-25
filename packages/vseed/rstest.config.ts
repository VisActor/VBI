import { defineConfig } from '@rstest/core'

export default defineConfig(() => {
  const mode = process.env.VSEED_TEST_MODE

  return {
    globals: true,
    testEnvironment: 'jsdom',
    setupFiles: ['./rstest.setup.ts'],
    include: ['tests/**/*.test.ts'],
    exclude: ['node_modules/**', 'dist/**', 'docs/**', '**/*.d.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      reporters: ['text', 'json', 'html', 'json-summary'],
      reportsDirectory: mode === 'unit' || mode === 'integration' ? `./coverage/${mode}` : './coverage',
      // Rstest 1.0 @rstest/coverage-v8 uses AST-based coverage; keep verified floors.
      thresholds:
        mode === 'unit'
          ? { statements: 81.2, lines: 82.4, branches: 67.0, functions: 78.1 }
          : mode === 'integration'
            ? undefined
            : { statements: 87.3, lines: 88.1, branches: 73.2, functions: 85.0 },
    },
    resolve: {
      alias: {
        src: './src',
        '@visactor/vseed': './src',
      },
    },
    output: {
      externals: ['@visactor/vchart', '@visactor/vtable'],
    },
  }
})
