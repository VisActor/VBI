import { assertionError } from '../assertions.mjs'

/** 固定多维构成样本覆盖分段仪表盘堆叠弧段、离散图例、指针、刻度轴与中心总计文案。 */
export function createSpec() {
  return {
    chartType: 'gaugeSegment',
    locale: 'en-US',
    dataset: [
      { channel: 'Direct', revenue: 420 },
      { channel: 'Partner', revenue: 260 },
      { channel: 'SelfServe', revenue: 140 },
    ],
    dimensions: [{ id: 'channel', alias: 'Channel', encoding: 'color' }],
    measures: [{ id: 'revenue', alias: 'Revenue', encoding: 'value' }],
  }
}

/** 校验构建结果包含三段堆叠环形数据、离散图例及中心指标组件。 */
export async function verify(page) {
  const ok = await page.evaluate(() => {
    const allSeries = window.__visualStage.getChart().getAllSeries() ?? []
    const segmentSeries = allSeries.find((item) => item.type === 'circularProgress')
    const latest = segmentSeries?.getViewData()?.latestData ?? []
    return (
      window.__visualSpec.type === 'common' &&
      allSeries.length === 1 &&
      latest.length === 3 &&
      window.__visualSpec.legends?.type === 'discrete' &&
      window.__visualSpec.indicator?.visible === true
    )
  })
  if (!ok) throw assertionError('分段仪表盘生成类型、堆叠段数、图例或中心指标不符')
}
