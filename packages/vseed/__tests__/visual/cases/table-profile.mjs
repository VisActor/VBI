import { assertionError } from '../assertions.mjs'

/** 覆盖表格统计首行（分类 Top-K + 数值 VChart 分布直方图 + 缺失红条 + 底部汇总行共存）。 */
export function createSpec() {
  return {
    chartType: 'table',
    locale: 'zh-CN',
    dataset: [
      { country: 'Afghanistan', status: 'Developing', year: 2015, life: 65.0 },
      { country: 'Albania', status: 'Developing', year: 2015, life: 77.8 },
      { country: 'Japan', status: 'Developed', year: 2015, life: 83.7 },
      { country: 'Sweden', status: 'Developed', year: 2014, life: 82.3 },
    ],
    dimensions: [
      { id: 'country', alias: 'Country', width: 210 },
      { id: 'status', alias: 'Status', width: 200 },
    ],
    measures: [
      { id: 'year', alias: 'Year', width: 170 },
      { id: 'life', alias: 'Life expectancy', width: 190 },
    ],
    totals: 'avg',
    profile: {
      rowCount: 100,
      columns: {
        country: {
          type: 'string',
          validCount: 100,
          missingCount: 0,
          distinctCount: 193,
          top: [
            { value: 'Afghanistan', count: 16 },
            { value: 'Albania', count: 16 },
            { value: 'Algeria', count: 16 },
          ],
          otherCount: 52,
        },
        status: {
          type: 'string',
          validCount: 100,
          missingCount: 0,
          distinctCount: 2,
          top: [
            { value: 'Developing', count: 82 },
            { value: 'Developed', count: 18 },
          ],
          otherCount: 0,
        },
        year: {
          type: 'number',
          validCount: 100,
          missingCount: 0,
          min: 2012,
          max: 2015,
          bins: [
            { min: 2012, max: 2012, count: 22 },
            { min: 2013, max: 2013, count: 28 },
            { min: 2014, max: 2014, count: 24 },
            { min: 2015, max: 2015, count: 26 },
          ],
        },
        life: {
          type: 'number',
          validCount: 92,
          missingCount: 8,
          min: 40,
          max: 85,
          bins: [
            { min: 40, max: 55, count: 12 },
            { min: 55, max: 70, count: 28 },
            { min: 70, max: 85, count: 52 },
          ],
        },
      },
    },
  }
}

/** 鼠标悬停统计首行数值列触发 VChart 交互后再移开，确保无运行时异常且截图稳定。 */
export async function exercise(page) {
  const target = await page.evaluate(() => {
    const table = window.__visualStage
    const rect = table.getCellRect(3, 1)
    return { x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2 }
  })
  const box = await page.locator('#chart').boundingBox()
  await page.mouse.move(box.x + target.x, box.y + target.y)
  await page.waitForTimeout(100)
  await page.mouse.move(0, 0)
  await page.waitForTimeout(100)
}

/** 校验冻结统计首行、数值列 VChart 单元、分类列 Top-K 文本及底部汇总行均正确生效。 */
export async function verify(page) {
  const result = await page.evaluate(() => {
    const table = window.__visualStage
    return {
      rowCount: table.rowCount,
      colCount: table.colCount,
      frozenRowCount: table.frozenRowCount,
      bottomFrozenRowCount: table.bottomFrozenRowCount,
      profileRowHeight: table.getRowHeight(1),
      countryProfile: table.getCellValue(0, 1),
      lifeProfile: table.getCellValue(3, 1),
      lifeCellType: table.getCellType(3, 1),
      firstBodyCountry: table.getCellValue(0, 2),
      firstBodyYear: String(table.getCellValue(2, 2)),
      bottomLabel: table.getCellValue(0, table.rowCount - 1),
    }
  })

  if (result.rowCount !== 7 || result.colCount !== 4) {
    throw assertionError(
      `表格行列数不符，期望 7x4（表头+统计首行+4行正文+汇总行），实际 ${result.rowCount}x${result.colCount}`,
    )
  }
  if (result.frozenRowCount !== 2 || result.bottomFrozenRowCount !== 1) {
    throw assertionError(
      `冻结行数不符，期望 frozenRowCount=2、bottomFrozenRowCount=1，实际 ${result.frozenRowCount}/${result.bottomFrozenRowCount}`,
    )
  }
  if (result.profileRowHeight !== 86) {
    throw assertionError(`统计首行高度不符，期望 86，实际 ${result.profileRowHeight}`)
  }
  if (result.lifeCellType !== 'chart' || !Array.isArray(result.lifeProfile) || result.lifeProfile.length !== 4) {
    throw assertionError(`数值列统计首行未按 VChart 分布渲染：${JSON.stringify(result)}`)
  }
  if (typeof result.countryProfile !== 'string' || !result.countryProfile.includes('其他 191 项')) {
    throw assertionError(`分类列统计首行内容不符：${String(result.countryProfile)}`)
  }
  if (result.firstBodyCountry !== 'Afghanistan' || result.firstBodyYear !== '2,015') {
    throw assertionError(`正文首行数据被污染：${result.firstBodyCountry} / ${result.firstBodyYear}`)
  }
  if (result.bottomLabel !== '平均') {
    throw assertionError(`底部汇总行标签不符：${String(result.bottomLabel)}`)
  }
}
