import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { describe, expect, it } from '@rstest/core'

const testDir = path.dirname(fileURLToPath(import.meta.url))
const esmEntry = path.resolve(testDir, '../../../dist/esm/index.js')
const hasBuiltEntry = existsSync(esmEntry)

describe('VSeed ESM entry compatibility', () => {
  it.skipIf(!hasBuiltEntry && !process.env.CI)(
    'loads cleanly in native Node.js ESM and builds charts using bundled dependencies',
    () => {
      expect(existsSync(esmEntry)).toBe(true)
      const content = readFileSync(esmEntry, 'utf8')
      expect(content).not.toMatch(/from\s+['"]@visactor\/(vdataset|vchart|vutils)['"]/)
      expect(content).not.toMatch(/from\s+['"]tinycolor2['"]/)

      const entryUrl = pathToFileURL(esmEntry).href
      const script = [
        `import * as vseed from ${JSON.stringify(entryUrl)};`,
        `vseed.registerAll();`,
        `const col = vseed.Builder.from({ chartType: 'column', dataset: [{ x: 'A', y: 1 }], animation: { loop: { enable: true, atmosphere: { color: '#fff' } } } }).build();`,
        `const box = vseed.Builder.from({ chartType: 'boxPlot', dataset: [{ x: 'A', y: 1 }, { x: 'A', y: 2 }, { x: 'A', y: 3 }, { x: 'A', y: 4 }] }).build();`,
        `const hist = vseed.Builder.from({ chartType: 'histogram', dataset: [{ y: 1 }, { y: 2 }, { y: 3 }, { y: 4 }] }).build();`,
        `console.log(JSON.stringify([col.type, box.type, hist.type]));`,
      ].join(' ')

      const result = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
        encoding: 'utf8',
      }).trim()
      expect(JSON.parse(result)).toEqual(['bar', 'boxPlot', 'histogram'])
    },
  )
})
