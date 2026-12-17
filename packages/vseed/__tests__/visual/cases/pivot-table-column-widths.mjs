import { assertionError } from '../assertions.mjs'

/** 透视表通过 columnWidths 设置行表头字段宽、指标默认宽及单列路径覆盖宽。 */
export function createSpec() {
  return {
    chartType: 'pivotTable',
    dataset: [
      { province: '浙江', region: '华东', sales: 120, profit: 30 },
      { province: '江苏', region: '华东', sales: 160, profit: 45 },
      { province: '北京', region: '华北', sales: 200, profit: 55 },
      { province: '天津', region: '华北', sales: 110, profit: 25 },
    ],
    dimensions: [
      { id: 'province', encoding: 'row' },
      { id: 'region', encoding: 'column' },
    ],
    measures: [{ id: 'sales' }, { id: 'profit' }],
    indicatorsAsCol: true,
    columnWidths: {
      byField: {
        province: 140,
        sales: 150,
      },
      byPath: [{ path: [{ dimensionId: 'region', value: '华东' }, { measureId: 'sales' }], width: 210 }],
    },
  }
}

/** 校验真实渲染的 PivotTable 中 byField 与 byPath 优先级生效。 */
export async function verify(page) {
  const result = await page.evaluate(() => {
    const table = window.__visualStage
    const cols = { province: table.getColWidth(0) }
    for (let col = table.rowHeaderLevelCount; col < table.colCount; col++) {
      const paths = table.getCellHeaderPaths(col, table.columnHeaderLevelCount)
      const region = paths.colHeaderPaths?.find((item) => item.dimensionKey === 'region')?.value
      const indicator = paths.colHeaderPaths?.find((item) => item.indicatorKey)?.indicatorKey
      if (region && indicator) {
        cols[`${region}:${indicator}`] = table.getColWidth(col)
      }
    }
    return cols
  })

  const expected = { province: 140, '华东:sales': 210, '华北:sales': 150 }
  for (const [key, value] of Object.entries(expected)) {
    if (result[key] !== value) {
      throw assertionError(`透视表列宽 ${key} 不符：期望 ${value}，实际 ${String(result[key])}`)
    }
  }
}
