export type ReadChartPng = () => string | Promise<string>

const pngPrefix = 'data:image/png;base64,'

async function pngDataUrl(readPng: ReadChartPng) {
  const url = await Promise.resolve().then(readPng)
  if (!url?.startsWith(pngPrefix) || url.length === pngPrefix.length) {
    throw new Error('Chart renderer returned no PNG')
  }
  return url
}

export async function downloadChartPng(readPng: ReadChartPng) {
  const url = await pngDataUrl(readPng)
  const link = document.createElement('a')
  link.href = url
  link.download = 'vbi-chart.png'
  link.click()
}

function pngBlob(dataUrl: string) {
  const binary = atob(dataUrl.slice(pngPrefix.length))
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < bytes.length; index++) {
    bytes[index] = binary.charCodeAt(index)
  }
  return new Blob([bytes], { type: 'image/png' })
}

export async function copyChartPng(readPng: ReadChartPng) {
  if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
    throw new Error('Image clipboard unavailable')
  }
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngDataUrl(readPng).then(pngBlob) })])
}
