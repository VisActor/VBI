export interface OutputColumn {
  id: string
  label: string
}

function cellText(value: unknown) {
  if (value == null) {
    return ''
  }
  return typeof value === 'object' ? JSON.stringify(value) : String(value)
}

function quote(value: unknown) {
  const raw = cellText(value)
  const text = typeof value === 'string' && /^(?:\s*[=+@-]|[\t\r\n])/.test(raw) ? "'" + raw : raw
  return '"' + text.replaceAll('"', '""') + '"'
}

export async function chartCsvBlob(columns: OutputColumn[], rows: Record<string, unknown>[]) {
  const parts: BlobPart[] = ['\ufeff', columns.map(({ label }) => quote(label)).join(',')]
  let lastYield = performance.now()
  for (let start = 0; start < rows.length; start += 2048) {
    const lines: string[] = []
    const end = Math.min(start + 2048, rows.length)
    for (let i = start; i < end; i++) {
      lines.push(columns.map(({ id }) => quote(rows[i][id])).join(','))
    }
    parts.push(new Blob(['\r\n', lines.join('\r\n')]))
    if (end < rows.length && performance.now() - lastYield >= 16) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0))
      lastYield = performance.now()
    }
  }
  return new Blob(parts, { type: 'text/csv;charset=utf-8' })
}

export async function downloadLocalCsv(columns: OutputColumn[], rows: Record<string, unknown>[]) {
  const blob = await chartCsvBlob(columns, rows)
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'vbi-chart-data.csv'
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
