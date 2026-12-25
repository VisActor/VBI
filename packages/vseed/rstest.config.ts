import { defineConfig } from '@rstest/core'

const sharedProjectConfig = {
  globals: true,
  resolve: {
    // Some visualization dependencies publish bundler-only ESM entry points.
    conditionNames: ['require', 'node', 'default'],
    alias: {
      src: './src',
      '@visactor/vseed': './src',
    },
  },
  output: {
    externals: ['@visactor/vchart', '@visactor/vtable'],
  },
}

export default defineConfig(() => {
  const mode = process.env.VSEED_TEST_MODE

  return {
    isolate: false,
    projects: [
      {
        ...sharedProjectConfig,
        name: 'vseed-unit',
        testEnvironment: 'jsdom',
        setupFiles: ['./rstest.setup.ts'],
        include: ['tests/unit/**/*.test.ts'],
        exclude: ['node_modules/**', 'dist/**', 'docs/**', '**/*.d.ts'],
      },
      {
        ...sharedProjectConfig,
        name: 'vseed-integration',
        testEnvironment: 'node',
        include: ['tests/integrations/**/*.test.ts', 'tests/examples/**/*.test.ts'],
        exclude: ['node_modules/**', 'dist/**', 'docs/**', '**/*.d.ts'],
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      reporters: ['text', 'json', 'html', 'json-summary'],
      reportsDirectory: mode === 'unit' || mode === 'integration' ? `./coverage/${mode}` : './coverage',
      // Rstest 1.0 @rstest/coverage-v8 uses AST-based coverage; keep verified floors.
      thresholds:
        mode === 'unit'
          ? { statements: 81.3, lines: 82.5, branches: 67.1, functions: 78.2 }
          : mode === 'integration'
            ? undefined
            : { statements: 87.35, lines: 88.2, branches: 73.35, functions: 85.1 },
    },
  }
})
