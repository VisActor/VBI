import * as Y from 'yjs'
import { toYMap } from 'src/vbi/normalize/to-y-map'

const cloneYValue = (value: unknown): unknown => {
  if (value instanceof Y.Map) {
    const copy = new Y.Map<any>()
    value.forEach((v, k) => copy.set(k, cloneYValue(v)))
    return copy
  }
  if (value instanceof Y.Array) {
    const copy = new Y.Array<any>()
    copy.push(value.toArray().map(cloneYValue))
    return copy
  }
  return structuredClone(value)
}

export const moveYArrayItem = (array: Y.Array<any>, id: string, toIndex: number): void => {
  if (Number.isNaN(toIndex)) return
  const items = array.toArray() as Y.Map<any>[]
  const fromIndex = items.findIndex((item) => item.get('id') === id)
  if (fromIndex === -1) return
  const clamped = Math.max(0, Math.min(Math.trunc(toIndex), items.length - 1))
  if (clamped === fromIndex) return
  const clone = cloneYValue(items[fromIndex])
  array.doc!.transact(() => {
    array.delete(fromIndex, 1)
    array.insert(clamped, [clone])
  })
}

export const replaceYArrayItems = (
  array: Y.Array<any>,
  items: unknown[] | undefined,
  ensureId: boolean | 'field' = false,
): void => {
  if (array.length > 0) {
    array.delete(0, array.length)
  }
  if (items && items.length > 0) {
    array.push(items.map((item) => toYMap(item as Record<string, any>, ensureId)))
  }
}

export const replaceFilterGroup = (
  target: Y.Map<any>,
  group: { id: string; op: 'and' | 'or'; conditions: unknown[] },
): void => {
  target.set('id', group.id)
  target.set('op', group.op)
  const conditions = target.get('conditions') as Y.Array<any>
  replaceYArrayItems(conditions, group.conditions, true)
}
