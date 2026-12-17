/**
 * @description 透视展开列的单段语义路径（存原始字段 ID 与原始值，不依赖列下标与展示别名）
 */
export type ColumnWidthPathItem =
  | {
      /** 维度字段 ID */
      dimensionId: string
      /** 维度原始值 */
      value: string | number
    }
  | {
      /** 指标字段 ID */
      measureId: string
    }

/**
 * @description 透视表或透视图中按列路径指定的单列宽度覆盖（按路径维度集合无序匹配，换序不失效，增删列维度自动回退）
 */
export type ColumnWidthByPath = {
  /** 列路径 */
  path: ColumnWidthPathItem[]
  /** 列宽，单位 px */
  width: number
}

/**
 * @description 表格、透视表与透视图通用的语义化列宽配置
 */
export type ColumnWidths = {
  /**
   * @description 按字段唯一 ID 配置列宽（单位 px）：
   * - 普通表：作用于任意维度或指标列
   * - 透视表：作用于行维度列、列维度列及指标默认列宽
   * - 透视图：作用于行维度列
   */
  byField?: Record<string, number>
  /**
   * @description 透视表或透视图中虚拟「指标名称」行表头列宽（单位 px）
   */
  indicatorHeaderWidth?: number
  /**
   * @description 透视表或透视图中按列维度展开后的单列宽度覆盖
   */
  byPath?: ColumnWidthByPath[]
}
