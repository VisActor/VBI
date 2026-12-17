import { assertionError } from '../assertions.mjs'

/** 透视表通过 columnWidths 规则设置行表头字段宽、指标默认宽、列分组宽及单列特异性覆盖宽。 */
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
    columnWidths: [
      { field: 'province', width: 140 },
      { field: 'sales', width: 150 },
      { columns: { region: '华东' }, width: 170 },
      { field: 'sales', columns: { region: '华东' }, width: 210 },
    ],
  }
}

/** 校验真实渲染的 PivotTable 中 { field, columns } > { columns } > { field } 优先级生效。 */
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

  const expected = { province: 140, '华东:sales': 210, '华东:profit': 170, '华北:sales': 150 }
  for (const [key, value] of Object.entries(expected)) {
    if (result[key] !== value) {
      throw assertionError(`透视表列宽 ${key} 不符：期望 ${value}，实际 ${String(result[key])}`)
    }
  }
}
