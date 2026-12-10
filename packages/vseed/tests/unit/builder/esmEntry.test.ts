import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const esmEntry = path.resolve(process.cwd(), 'dist/esm/index.js')

describe('VSeed ESM entry compatibility', () => {
  it('loads cleanly in native Node.js ESM without bare CJS/extensionless package imports', () => {
    if (!existsSync(esmEntry)) {
      return
    }
    const content = readFileSync(esmEntry, 'utf8')
    expect(content).not.toMatch(/from\s+['"]@visactor\/(vdataset|vchart|vutils)['"]/)
    expect(content).not.toMatch(/from\s+['"]tinycolor2['"]/)

    const result = execFileSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        `import * as vseed from ${JSON.stringify(esmEntry)}; vseed.registerAll(); const spec = vseed.Builder.from({ chartType: 'column', dataset: [{ x: 'A', y: 1 }] }).build(); console.log(spec.type);`,
      ],
      { encoding: 'utf8' },
    ).trim()
    expect(result).toBe('bar')
  })
})
