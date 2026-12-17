import { assertionError } from '../assertions.mjs'

/** 带行维度的透视柱图，覆盖较长中文行表头在列宽缩窄后的折行展示。 */
export function createSpec() {
  return {
    chartType: 'column',
    dataset: [
      { delivery_method: '一级', customer_type: '公司', sales: 644400 },
      { delivery_method: '二级', customer_type: '公司', sales: 1120900 },
      { delivery_method: '一级', customer_type: '消费者', sales: 1250000 },
      { delivery_method: '二级', customer_type: '消费者', sales: 1831700 },
      { delivery_method: '一级', customer_type: '小型企业', sales: 920000 },
      { delivery_method: '二级', customer_type: '小型企业', sales: 1410000 },
    ],
    dimensions: [
      { id: 'delivery_method', encoding: 'xAxis' },
      { id: 'customer_type', encoding: 'row' },
    ],
    measures: [{ id: 'sales', encoding: 'yAxis' }],
  }
}

/** 真实拖拽行表头右边界将其缩窄到约 44px，触发折行而非省略。 */
export async function exercise(page) {
  const drag = await page.evaluate(() => {
    const table = window.__visualStage
    const row = table.columnHeaderLevelCount
    const rect = table.getCellRect(0, row)
    window.__initialRowHeaderWidth = table.getColWidth(0)
    return {
      startX: rect.right,
      y: (rect.top + rect.bottom) / 2,
      targetWidth: 44,
    }
  })
  const box = await page.locator('#chart').boundingBox()
  await page.mouse.move(box.x + drag.startX, box.y + drag.y)
  await page.mouse.down()
  await page.mouse.move(box.x + drag.targetWidth, box.y + drag.y, { steps: 10 })
  await page.mouse.up()
  // 移开鼠标避免残留 hover 高亮与 tooltip 影响确定性截图。
  await page.mouse.move(0, 0)
}

/** 校验透视图 spec 开启 autoWrapText，且缩窄后较长中文行表头实际按多行绘制而非省略。 */
export async function verify(page) {
  const result = await page.evaluate(() => {
    const table = window.__visualStage
    const startRow = table.columnHeaderLevelCount
    const narrowedWidth = table.getColWidth(0)
    const cells = [0, 1, 2].map((offset) => {
      const row = startRow + offset
      const value = table.getCellValue(0, row)
      const cell = table.scenegraph.getCell(0, row)
      const textMark = cell?.getChildByName('text')
      const lines = (textMark?.cache?.layoutData?.lines ?? []).map((line) => line.str)
      return {
        value,
        autoWrapText: textMark?.attribute?.autoWrapText,
        whiteSpace: textMark?.attribute?.whiteSpace,
        lines,
      }
    })
    return {
      specAutoWrapText: window.__visualSpec?.autoWrapText,
      initialWidth: window.__initialRowHeaderWidth,
      narrowedWidth,
      cells,
    }
  })

  if (result.specAutoWrapText !== true) {
    throw assertionError(`透视图 spec 未开启 autoWrapText，当前值：${String(result.specAutoWrapText)}`)
  }
  if (!(result.narrowedWidth < result.initialWidth && result.narrowedWidth <= 50)) {
    throw assertionError(`行表头列宽未按预期缩窄：${result.initialWidth} -> ${result.narrowedWidth}`)
  }
  for (const label of ['消费者', '小型企业']) {
    const cell = result.cells.find((item) => item.value === label)
    if (!cell) {
      throw assertionError(`未找到行表头单元格：${label}`)
    }
    if (cell.autoWrapText !== true || cell.whiteSpace !== 'normal') {
      throw assertionError(`行表头 ${label} 未启用换行样式：${JSON.stringify(cell)}`)
    }
    if (cell.lines.length < 2 || cell.lines.join('') !== label) {
      throw assertionError(`行表头 ${label} 缩窄后未完整换行展示，当前行内容：${JSON.stringify(cell.lines)}`)
    }
  }
}
