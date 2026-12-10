import * as Y from 'yjs'
import type { ObserveDeepCallback } from 'src/types/builder/observe'
import { id } from 'src/utils/id'
import { zVBICalculation, type VBICalculation } from 'src/types/queryDSL/calculation'
import { moveYArrayItem } from 'src/query-builder/utils/move-y-array-item'
import { CalculationNodeBuilder } from './calculation-node-builder'

/** @description 管理查询结果上的计算列，所有修改参与 Yjs 事务。协同各端从同一初始化更新恢复，容器初始化应在分发前完成。 */
export class CalculationsBuilder<
  TField extends VBICalculation = VBICalculation,
  TNode extends CalculationNodeBuilder<TField> = CalculationNodeBuilder<TField>,
> {
  constructor(
    protected doc: Y.Doc,
    protected dsl: Y.Map<any>,
  ) {
    doc.transact(() => {
      if (dsl.get('calculations') === undefined) dsl.set('calculations', new Y.Array())
    })
  }

  private get items(): Y.Array<Y.Map<any>> {
    return this.dsl.get('calculations')
  }

  /** @description 添加计算列；表达式引用基础查询的维度或度量 ID。 */
  add(expr: string, callback: (node: TNode) => void, options?: { id?: string }): this {
    const value = zVBICalculation.parse({ id: options?.id ?? id.uuid(), alias: expr, expr })
    this.doc.transact(() => {
      const yMap = new Y.Map(Object.entries(value))
      this.items.push([yMap])
      callback(this.createNode(yMap))
    })
    return this
  }

  /** @description 删除指定 ID 的计算列。 */
  remove(id: string): this {
    this.doc.transact(() => {
      const index = this.items.toArray().findIndex((item) => item.get('id') === id)
      if (index !== -1) this.items.delete(index, 1)
    })
    return this
  }

  /** @description 移动指定 ID 的计算列到目标索引位置。 */
  move(id: string, toIndex: number): this {
    moveYArrayItem(this.items, id, toIndex)
    return this
  }

  /** @description 更新指定 ID 的计算列。 */
  update(id: string, callback: (node: TNode) => void): this {
    const node = this.find((node) => node.getId() === id)
    if (!node) throw new Error(`Calculation with id "${id}" not found`)
    this.doc.transact(() => callback(node))
    return this
  }

  /** @description 按条件查找第一个计算列。 */
  find(predicate: (node: TNode, index: number) => boolean): TNode | undefined {
    return this.findAll().find(predicate)
  }

  /** @description 获取全部计算列。 */
  findAll(): TNode[] {
    return this.items.toArray().map((item) => this.createNode(item))
  }

  /** @description 导出计算列配置。 */
  toJSON(): TField[] {
    return this.findAll().map((node) => node.toJSON())
  }

  /** @description 监听计算列变化，返回取消监听的函数。 */
  observe(callback: ObserveDeepCallback): () => void {
    this.items.observeDeep(callback)
    return () => {
      this.items.unobserveDeep(callback)
    }
  }

  protected createNode(yMap: Y.Map<any>): TNode {
    return new CalculationNodeBuilder(yMap) as TNode
  }
}
