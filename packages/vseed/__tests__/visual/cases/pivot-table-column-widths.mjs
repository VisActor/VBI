import { assertionError } from '../assertions.mjs'

/** 透视表在多级列维度下通过 columnWidths 规则设置行表头字段宽、指标默认宽、部分/完整列分组宽及单列特异性覆盖宽。 */
export function createSpec() {
  return {
    chartType: 'pivotTable',
    dataset: [
      { province: '浙江', region: '华东', year: 2024, sales: 120, profit: 30 },
      { province: '浙江', region: '华东', year: 2025, sales: 160, profit: 45 },
      { province: '北京', region: '华北', year: 2024, sales: 200, profit: 55 },
      { province: '北京', region: '华北', year: 2025, sales: 110, profit: 25 },
    ],
    dimensions: [
      { id: 'province', encoding: 'row' },
      { id: 'region', encoding: 'column' },
      { id: 'year', encoding: 'column' },
    ],
    measures: [{ id: 'sales' }, { id: 'profit' }],
    indicatorsAsCol: true,
    columnWidths: [
      { field: 'province', width: 130 },
      { field: 'sales', width: 120 },
      { columns: { region: '华东' }, width: 160 },
      { columns: { region: '华东', year: 2024 }, width: 185 },
      { field: 'sales', columns: { region: '华东' }, width: 205 },
      { field: 'sales', columns: { region: '华东', year: 2024 }, width: 240 },
    ],
  }
}

/** 校验真实渲染的多级列维度 PivotTable 中部分条件路径补全与 { field, columns } > { columns } > { field } 优先级生效。 */
export async function verify(page) {
  const result = await page.evaluate(() => {
    const table = window.__visualStage
    const cols = { province: table.getColWidth(0) }
    for (let col = table.rowHeaderLevelCount; col < table.colCount; col++) {
      const paths = table.getCellHeaderPaths(col, table.columnHeaderLevelCount)
      const region = paths.colHeaderPaths?.find((item) => item.dimensionKey === 'region')?.value
      const year = paths.colHeaderPaths?.find((item) => item.dimensionKey === 'year')?.value
      const indicator = paths.colHeaderPaths?.find((item) => item.indicatorKey)?.indicatorKey
      if (region && year != null && indicator) {
        cols[`${region}:${year}:${indicator}`] = table.getColWidth(col)
      }
    }
    return cols
  })

  const expected = {
    province: 130,
    '华东:2024:sales': 240,
    '华东:2024:profit': 185,
    '华东:2025:sales': 205,
    '华东:2025:profit': 160,
    '华北:2024:sales': 120,
    '华北:2025:sales': 120,
  }
  for (const [key, value] of Object.entries(expected)) {
    if (result[key] !== value) {
      throw assertionError(`透视表列宽 ${key} 不符：期望 ${value}，实际 ${String(result[key])}`)
    }
  }
}
