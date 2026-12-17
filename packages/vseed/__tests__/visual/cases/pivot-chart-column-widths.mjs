import { assertionError } from '../assertions.mjs'

/** 透视柱图通过 columnWidths 规则分别设置行表头字段宽与按列维度取值展开的分面列宽。 */
export function createSpec() {
  return {
    chartType: 'column',
    dataset: [
      { method: '一级', customer_type: '公司', region: '华东', sales: 120 },
      { method: '二级', customer_type: '公司', region: '华东', sales: 180 },
      { method: '一级', customer_type: '消费者', region: '华东', sales: 150 },
      { method: '二级', customer_type: '消费者', region: '华东', sales: 210 },
      { method: '一级', customer_type: '公司', region: '华北', sales: 90 },
      { method: '二级', customer_type: '公司', region: '华北', sales: 140 },
      { method: '一级', customer_type: '消费者', region: '华北', sales: 110 },
      { method: '二级', customer_type: '消费者', region: '华北', sales: 160 },
      { method: '一级', customer_type: '公司', region: '华南', sales: 130 },
      { method: '二级', customer_type: '公司', region: '华南', sales: 170 },
      { method: '一级', customer_type: '消费者', region: '华南', sales: 140 },
      { method: '二级', customer_type: '消费者', region: '华南', sales: 190 },
    ],
    dimensions: [
      { id: 'method', encoding: 'xAxis' },
      { id: 'customer_type', encoding: 'row' },
      { id: 'region', encoding: 'column' },
    ],
    measures: [{ id: 'sales', encoding: 'yAxis' }],
    columnWidths: [
      { field: 'customer_type', width: 120 },
      { columns: { region: '华东' }, width: 320 },
      { columns: { region: '华北' }, width: 220 },
      { columns: { region: '华南' }, width: 260 },
    ],
  }
}

/** 校验真实渲染的 PivotChart 行表头与各分面列宽精确匹配 columnWidths 配置。 */
export async function verify(page) {
  const result = await page.evaluate(() => {
    const table = window.__visualStage
    const widths = {}
    widths.rowHeader = table.getColWidth(0)
    for (let col = table.rowHeaderLevelCount; col < table.colCount; col++) {
      const paths = table.getCellHeaderPaths(col, table.columnHeaderLevelCount)
      const regionPath = paths.colHeaderPaths?.find((item) => item.dimensionKey === 'region')
      if (regionPath) {
        widths[regionPath.value] = table.getColWidth(col)
      }
    }
    return widths
  })

  const expected = { rowHeader: 120, 华东: 320, 华北: 220, 华南: 260 }
  for (const [key, value] of Object.entries(expected)) {
    if (result[key] !== value) {
      throw assertionError(`透视图列宽 ${key} 不符：期望 ${value}，实际 ${String(result[key])}`)
    }
  }
}
