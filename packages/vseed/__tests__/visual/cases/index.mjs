/** 首批图表、表格和交互用例；新增必须显式登记。 */
export const cases = [
  {
    id: 'column',
    purpose: 'VSeed DSL 生成柱图配置并实际绘制',
    file: './column.mjs',
  },
  {
    id: 'table',
    purpose: 'VSeed 表格字段和值正确映射',
    file: './table.mjs',
  },
  {
    id: 'table-select',
    purpose: '真实鼠标选择表格单元并验证事件与选区',
    file: './table-select.mjs',
  },
  {
    id: 'chart-update',
    purpose: '更新 VSeed DSL 后实例使用新的数据配置',
    file: './chart-update.mjs',
  },
  {
    id: 'waterfall',
    purpose: 'VSeed DSL 生成瀑布图配置、自动总计柱与引导线并实际绘制',
    file: './waterfall.mjs',
  },
  {
    id: 'gauge',
    purpose: 'VSeed DSL 生成仪表盘进度环、指针、刻度轴与中心指标并实际绘制',
    file: './gauge.mjs',
  },
  {
    id: 'gauge-segment',
    purpose: 'VSeed DSL 生成分段仪表盘多段构成、离散图例、指针与中心指标并实际绘制',
    file: './gauge-segment.mjs',
  },
  {
    id: 'pivot-chart-header-wrap',
    purpose: '透视图行表头列宽缩窄后按多行换行展示而非省略',
    file: './pivot-chart-header-wrap.mjs',
  },
  {
    id: 'table-profile',
    purpose: '表格统计首行展示分类 Top-K、原生 VChart 数值分布直方图并与底部汇总行共存',
    file: './table-profile.mjs',
  },
]
/** Node 与浏览器读取相同冻结模块。 */
export function loadCase(item) {
  return import(item.file)
}
