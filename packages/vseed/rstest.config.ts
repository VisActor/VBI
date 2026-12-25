import { defineConfig } from '@rstest/core'

const isolatedMockTests = [
  'tests/unit/pipeline/spec/chart/pipes/regressionLine/ecdfRegressionLine.test.ts',
  'tests/unit/pipeline/spec/chart/pipes/regressionLine/kdeRegressionLine.test.ts',
  'tests/unit/pipeline/spec/table/pipes/cellStyle/cellStyle.test.ts',
]

const sharedProjectConfig = {
  globals: true,
  pool: 'threads' as const,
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
    projects: [
      {
        ...sharedProjectConfig,
        name: 'vseed-unit',
        testEnvironment: 'jsdom',
        isolate: false,
        setupFiles: ['./rstest.setup.ts'],
        include: ['tests/unit/**/*.test.ts'],
        exclude: ['node_modules/**', 'dist/**', 'docs/**', '**/*.d.ts', ...isolatedMockTests],
      },
      {
        ...sharedProjectConfig,
        name: 'vseed-isolated',
        testEnvironment: 'node',
        isolate: true,
        include: isolatedMockTests,
      },
      {
        ...sharedProjectConfig,
        name: 'vseed-integration',
        testEnvironment: 'node',
        isolate: false,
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
          ? { statements: 81.2, lines: 82.4, branches: 67.0, functions: 78.1 }
          : mode === 'integration'
            ? undefined
            : { statements: 87.3, lines: 88.1, branches: 73.2, functions: 85.0 },
    },
  }
})
