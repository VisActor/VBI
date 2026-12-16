export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let currentRow: string[] = []
  let currentCell = ''
  let inQuotes = false

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]
    const nextChar = text[index + 1]

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        currentCell += '"'
        index += 1
      } else {
        inQuotes = !inQuotes
      }
      continue
    }

    if (char === ',' && !inQuotes) {
      currentRow.push(currentCell)
      currentCell = ''
      continue
    }

    if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && nextChar === '\n') {
        index += 1
      }
      currentRow.push(currentCell)
      currentCell = ''
      if (currentRow.some((cell) => cell.length > 0)) {
        rows.push(currentRow)
      }
      currentRow = []
      continue
    }

    currentCell += char
  }

  currentRow.push(currentCell)
  if (currentRow.some((cell) => cell.length > 0)) {
    rows.push(currentRow)
  }

  if (rows.length > 0 && rows[0][0]) {
    rows[0][0] = rows[0][0].replace(/^\uFEFF/, '')
  }

  return rows
}

const WORKER_THRESHOLD_BYTES = 64 * 1024

function runParseInWorker(text: string): Promise<string[][]> {
  return new Promise((resolve, reject) => {
    const workerSource = `const parse = (${parseCsv.toString()});\nself.onmessage = function(e) { try { self.postMessage({ ok: true, rows: parse(e.data) }); } catch (err) { self.postMessage({ ok: false, message: String(err) }); } };`
    const blob = new Blob([workerSource], { type: 'text/javascript' })
    const url = URL.createObjectURL(blob)
    let worker: Worker
    try {
      worker = new Worker(url)
    } catch (error) {
      URL.revokeObjectURL(url)
      reject(error)
      return
    }
    const cleanup = () => {
      worker.terminate()
      URL.revokeObjectURL(url)
    }
    worker.onmessage = (event: MessageEvent<{ ok: boolean; rows?: string[][]; message?: string }>) => {
      cleanup()
      if (event.data?.ok && Array.isArray(event.data.rows)) {
        resolve(event.data.rows)
      } else {
        reject(new Error(event.data?.message || 'CSV worker failed'))
      }
    }
    worker.onerror = (event) => {
      cleanup()
      reject(new Error(event.message || 'CSV worker error'))
    }
    worker.postMessage(text)
  })
}

/**
 * Parses CSV text, offloading payloads >= 64 KB to an inline Web Worker when supported,
 * with transparent main-thread fallback for SSR, jsdom, or strict CSP environments.
 */
export async function parseCsvAsync(text: string): Promise<string[][]> {
  if (
    text.length < WORKER_THRESHOLD_BYTES ||
    typeof Worker === 'undefined' ||
    typeof Blob === 'undefined' ||
    typeof URL?.createObjectURL !== 'function'
  ) {
    return parseCsv(text)
  }
  try {
    return await runParseInWorker(text)
  } catch {
    return parseCsv(text)
  }
}
