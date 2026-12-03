import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'

function createFixture(context) {
  const root = mkdtempSync(join(tmpdir(), 'coverage-badge-'))
  context.after(() => rmSync(root, { recursive: true, force: true }))
  const script = join(root, 'scripts/build-coverage-badge.mjs')
  mkdirSync(dirname(script))
  copyFileSync(new URL('./build-coverage-badge.mjs', import.meta.url), script)

  return {
    report(packageName, pct, directory = 'coverage') {
      const folder = join(root, 'packages', packageName, directory)
      mkdirSync(folder, { recursive: true })
      writeFileSync(join(folder, 'coverage-summary.json'), JSON.stringify({ total: { lines: { pct } } }))
    },
    run(packageName) {
      return spawnSync(process.execPath, [script, packageName], { cwd: root, encoding: 'utf8' })
    },
    badge(packageName) {
      return readFileSync(join(root, 'docs/badges', `${packageName}.svg`), 'utf8')
    },
  }
}

test('refreshes each package badge from its full-suite line coverage report', (context) => {
  const fixture = createFixture(context)
  fixture.report('vseed', 86.15, 'coverage/unit')

  for (const [packageName, pct] of Object.entries({ vbi: 100, vquery: 99.5, vseed: 91.72 })) {
    fixture.report(packageName, pct)
    const result = fixture.run(packageName)
    assert.equal(result.status, 0, result.stderr)
    assert.ok(fixture.badge(packageName).includes(`>${pct.toFixed(2)}%</text>`))
  }

  const vbiBadge = fixture.badge('vbi')
  fixture.report('vseed', 92.03)
  const result = fixture.run('vseed')
  assert.equal(result.status, 0, result.stderr)
  assert.ok(fixture.badge('vseed').includes('>92.03%</text>'))
  assert.equal(fixture.badge('vbi'), vbiBadge)
})

test('leaves the last badge intact if the new report is invalid', (context) => {
  const fixture = createFixture(context)
  fixture.report('vbi', 100)
  const valid = fixture.run('vbi')
  assert.equal(valid.status, 0, valid.stderr)
  const badge = fixture.badge('vbi')

  fixture.report('vbi', '100')
  const invalid = fixture.run('vbi')
  assert.equal(invalid.status, 1)
  assert.match(invalid.stderr, /Invalid line coverage/)
  assert.equal(fixture.badge('vbi'), badge)
})
