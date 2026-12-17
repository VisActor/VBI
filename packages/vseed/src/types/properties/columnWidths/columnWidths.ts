/**
 * @description 表格、透视表与透视图通用的语义化列宽规则
 */
export type ColumnWidth =
  | {
      /**
       * @description 目标字段 ID（普通表列、透视行表头维度、透视指标）
       */
      field: string
      /**
       * @description 可选：限定到透视列维度取值条件（键值对，顺序无关，如 { region: '华东' }）；不填时作用于该字段全部列
       */
      columns?: Record<string, string | number>
      /**
       * @description 列宽，单位 px
       */
      width: number
    }
  | {
      /**
       * @description 透视列维度取值条件（键值对，顺序无关，如 { region: '华东' }），作用于该列路径下的全部展开列
       */
      columns: Record<string, string | number>
      /**
       * @description 列宽，单位 px
       */
      width: number
    }
  | {
      /**
       * @description 透视表或透视图虚拟「指标名称」行表头列
       */
      role: 'indicatorHeader'
      /**
       * @description 列宽，单位 px
       */
      width: number
    }

/**
 * @description 表格、透视表与透视图通用的语义化列宽规则列表（高特异性规则优先，同优先级后者覆盖前者）
 */
export type ColumnWidths = ColumnWidth[]
