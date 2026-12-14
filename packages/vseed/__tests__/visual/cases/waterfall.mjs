import { assertionError } from '../assertions.mjs'

/** 固定增减样本覆盖瀑布图正负变化、引导线与自动总计柱。 */
export function createSpec() {
  return {
    chartType: 'waterfall',
    locale: 'en-US',
    dataset: [
      { category: 'Start', amount: 120 },
      { category: 'Growth', amount: 80 },
      { category: 'Churn', amount: -45 },
    ],
    dimensions: [{ id: 'category', alias: 'Category' }],
    measures: [{ id: 'amount', alias: 'Amount' }],
  }
}

/** 校验构建结果确为瀑布图，且自动总计数据已进入真实 VChart 实例。 */
export async function verify(page) {
  const ok = await page.evaluate(() => {
    const series = window.__visualStage.getChart().getAllSeries()[0]
    const latest = series?.getViewData()?.latestData ?? []
    return window.__visualSpec.type === 'waterfall' && latest.length === 4
  })
  if (!ok) throw assertionError('瀑布图生成类型或数据数量（含总计柱）不符')
}
