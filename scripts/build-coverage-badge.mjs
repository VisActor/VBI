import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const packageName = process.argv[2]
if (!['vbi', 'vquery', 'vseed'].includes(packageName)) {
  throw new Error('Expected a package name: vbi, vquery, or vseed')
}

const report = new URL(`../packages/${packageName}/coverage/coverage-summary.json`, import.meta.url)
const { total } = JSON.parse(readFileSync(report, 'utf8'))
const coverage = total?.lines?.pct
if (!Number.isFinite(coverage) || coverage < 0 || coverage > 100) {
  throw new Error(`Invalid line coverage in ${report.pathname}`)
}

const percentage = `${coverage.toFixed(2)}%`
const color = coverage >= 90 ? '#237a34' : coverage >= 70 ? '#805500' : '#aa2525'
const badge = `<svg xmlns="http://www.w3.org/2000/svg" width="136" height="20" role="img" aria-label="Line coverage: ${percentage}">
  <title>Line coverage: ${percentage}</title>
  <rect width="136" height="20" rx="3" fill="${color}"/>
  <path fill="#555" d="M3 0h80v20H3a3 3 0 0 1-3-3V3a3 3 0 0 1 3-3Z"/>
  <g fill="#fff" font-family="Verdana, sans-serif" font-size="11" text-anchor="middle">
    <text x="41.5" y="14">Line coverage</text>
    <text x="109.5" y="14">${percentage}</text>
  </g>
</svg>
`

const badgeDirectory = new URL('../docs/badges/', import.meta.url)
const output = new URL(`${packageName}.svg`, badgeDirectory)
if (!existsSync(output) || readFileSync(output, 'utf8') !== badge) {
  mkdirSync(badgeDirectory, { recursive: true })
  writeFileSync(output, badge)
}
