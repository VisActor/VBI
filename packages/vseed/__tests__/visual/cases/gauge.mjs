import { assertionError } from '../assertions.mjs'

/** 固定 KPI 样本覆盖仪表盘进度环、指针、刻度轴与中心指标文案。 */
export function createSpec() {
  return {
    chartType: 'gauge',
    locale: 'en-US',
    dataset: [{ metric: 'SLA', score: 78 }],
    dimensions: [{ id: 'metric', alias: 'Metric' }],
    measures: [{ id: 'score', alias: 'Score' }],
    min: 0,
    max: 100,
  }
}

/** 校验构建结果确为仪表盘，且进度环系列、中心指标与扩展图形均已进入真实 VChart 实例。 */
export async function verify(page) {
  const ok = await page.evaluate(() => {
    const allSeries = window.__visualStage.getChart().getAllSeries() ?? []
    const progressSeries = allSeries.find((item) => item.type === 'circularProgress')
    const latest = progressSeries?.getViewData()?.latestData ?? []
    const extMarks = window.__visualSpec.extensionMark ?? []
    return (
      window.__visualSpec.type === 'gauge' &&
      Boolean(progressSeries) &&
      latest.length === 1 &&
      window.__visualSpec.indicator?.visible === true &&
      Array.isArray(extMarks) &&
      extMarks.length > 0
    )
  })
  if (!ok) throw assertionError('仪表盘生成类型、进度环系列、中心指标或扩展标记不符')
}
