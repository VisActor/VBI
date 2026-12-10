import type * as Y from 'yjs'
import type { VBIQueryMeasure, VBIWhereGroup } from 'src/types/queryDSL'
import { zVBIWhereGroup } from 'src/types/queryDSL/whereFilter/filters'
import type { VBISort } from 'src/types/queryDSL/sort'

/**
 * @description 度量节点构建器，用于配置单个度量
 */
export class QueryMeasureNodeBuilder<TNode extends VBIQueryMeasure = VBIQueryMeasure> {
  constructor(protected yMap: Y.Map<any>) {}

  /**
   * @description 获取节点 ID
   */
  getId(): string {
    return this.yMap.get('id')
  }

  /**
   * @description 获取字段名
   */
  getField(): string {
    return this.yMap.get('field')
  }

  /**
   * @description 设置字段名
   * @param field - 字段名
   */
  setField(field: string): this {
    this.yMap.set('field', field)
    return this
  }

  /**
   * @description 获取显示名称
   */
  getAlias(): string {
    return this.yMap.get('alias')
  }

  /**
   * @description 获取聚合配置
   */
  getAggregate(): VBIQueryMeasure['aggregate'] {
    return this.yMap.get('aggregate')
  }

  /**
   * @description 获取条件聚合筛选配置
   */
  getWhere(): VBIWhereGroup | undefined {
    const where = this.yMap.get('where') as VBIWhereGroup | undefined
    return where ? structuredClone(where) : undefined
  }

  /**
   * @description 设置条件聚合筛选配置
   * @param where - 条件筛选组
   */
  setWhere(where: VBIWhereGroup): this {
    const parsed = zVBIWhereGroup.parse(where)
    this.yMap.set('where', structuredClone(parsed))
    return this
  }

  /**
   * @description 清除条件聚合筛选配置
   */
  clearWhere(): this {
    this.yMap.delete('where')
    return this
  }

  /**
   * @description 获取排序配置
   */
  getSort(): VBISort | undefined {
    return this.yMap.get('sort')
  }

  /**
   * @description 设置显示名称
   * @param alias - 显示名称
   */
  setAlias(alias: string): this {
    this.yMap.set('alias', alias)
    return this
  }

  /**
   * @description 设置排序配置
   * @param sort - 排序配置
   */
  setSort(sort: VBISort): this {
    this.yMap.set('sort', sort)
    return this
  }

  /**
   * @description 设置聚合函数
   * @param aggregate - 聚合配置
   */
  setAggregate(aggregate: VBIQueryMeasure['aggregate']): this {
    this.yMap.set('aggregate', aggregate)
    return this
  }

  /**
   * @description 清除排序配置
   */
  clearSort(): this {
    this.yMap.delete('sort')
    return this
  }

  /**
   * @description 导出为 JSON
   */
  toJSON(): TNode {
    return this.yMap.toJSON() as TNode
  }
}
