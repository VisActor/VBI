export interface TableProfileBin {
  /**
   * @description 分箱下界（离散值时与 max 相等）
   */
  min: number
  /**
   * @description 分箱上界（离散值时与 min 相等）
   */
  max: number
  /**
   * @description 落入该分箱的记录数
   */
  count: number
}

export interface TableProfileCategoryItem {
  /**
   * @description 分类取值
   */
  value: string
  /**
   * @description 该分类值的记录数
   */
  count: number
}

export interface TableColumnProfile {
  /**
   * @description 列统计类型：数值列展示分布直方图，分类列展示 Top-K 频次，unknown 展示占位状态
   */
  type: 'number' | 'string' | 'unknown'
  /**
   * @description 有效记录数
   */
  validCount: number
  /**
   * @description 缺失记录数
   */
  missingCount: number
  /**
   * @description 数值列最小值
   */
  min?: number
  /**
   * @description 数值列最大值
   */
  max?: number
  /**
   * @description 数值列分箱或离散值频次列表
   */
  bins?: TableProfileBin[]
  /**
   * @description 分类列唯一有效值总数，用于计算“其他 N 项”的项数
   */
  distinctCount?: number
  /**
   * @description 分类列高频项列表
   */
  top?: TableProfileCategoryItem[]
  /**
   * @description 分类列除 top 外的其余有效记录数
   */
  otherCount?: number
}

export interface TableProfile {
  /**
   * @description 统计范围内的总记录数
   */
  rowCount: number
  /**
   * @description 按列 ID（对应 dimension.id / measure.id）映射的列概况数据
   */
  columns: Record<string, TableColumnProfile>
  /**
   * @description 分类列展示的高频项上限（不含“其他”与“缺失值”行）
   */
  topK?: number
  /**
   * @description 统计首行行高，单位为 px
   * @default 86
   */
  height?: number
  /**
   * @description 是否展示缺失值分布或缺失行
   * @default true
   */
  showMissing?: boolean
}
