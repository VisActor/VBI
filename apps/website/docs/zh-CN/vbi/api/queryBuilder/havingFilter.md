# HavingFilterBuilder

Having 过滤构建器，用于添加、修改、删除分组后过滤条件。Having 过滤在数据聚合后生效，用于筛选分组结果

## 方法

### constructor

**定义**:

```typescript
constructor(doc: Y.Doc, dsl: Y.Map<any>)
```

**参数**:

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `doc` | Y.Doc | - |
| `dsl` | Y.Map&lt;any> | - |

### getConditions

**定义**:

```typescript
getConditions(): Y.Array<any>
```

**返回**: `Y.Array<any>`

### getOperator

获取根过滤组的逻辑操作符。

**定义**:

```typescript
getOperator(): 'and' | 'or'
```

**返回**: `'and' \| 'or'`

### setOperator

设置根过滤组的逻辑操作符，保留已有条件及其 ID。

**定义**:

```typescript
setOperator(op: 'and' | 'or'): this
```

**返回**: `this`

**参数**:

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `op` | 'and' \| 'or' | - |

### add

添加一个 Having 过滤条件

**定义**:

```typescript
add(field: string, callback: (node: HavingFilterNodeBuilder) => void, options?: { id?: string }): HavingFilterBuilder
```

**返回**: `HavingFilterBuilder`

**参数**:

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `field` | string | - 字段名 |
| `callback` | (node: HavingFilterNodeBuilder) => void | - 回调函数 |
| `options?` | { id?: string } | - |

### addGroup

添加一个 Having 分组

**定义**:

```typescript
addGroup(op: 'and' | 'or', callback: (group: HavingGroupBuilder) => void, options?: { id?: string }): HavingFilterBuilder
```

**返回**: `HavingFilterBuilder`

**参数**:

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `op` | 'and' \| 'or' | - 逻辑操作符 |
| `callback` | (group: HavingGroupBuilder) => void | - 回调函数 |
| `options?` | { id?: string } | - |

### move

移动指定 ID 的根条件或分组到目标索引位置

**定义**:

```typescript
move(id: string, toIndex: number): HavingFilterBuilder
```

**返回**: `HavingFilterBuilder`

**参数**:

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | - |
| `toIndex` | number | - |

### update

更新指定 ID 的过滤条件

**定义**:

```typescript
update(id: string, callback: (node: HavingFilterNodeBuilder) => void): HavingFilterBuilder
```

**返回**: `HavingFilterBuilder`

**参数**:

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | - 过滤条件 ID |
| `callback` | (node: HavingFilterNodeBuilder) => void | - 回调函数 |

### updateGroup

更新指定 ID 的分组

**定义**:

```typescript
updateGroup(id: string, callback: (group: HavingGroupBuilder) => void): HavingFilterBuilder
```

**返回**: `HavingFilterBuilder`

**参数**:

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | - 分组 ID |
| `callback` | (group: HavingGroupBuilder) => void | - 回调函数 |

### remove

删除指定 ID 的条件或指定索引的项

**定义**:

```typescript
remove(idOrIndex: string | number): HavingFilterBuilder
```

**返回**: `HavingFilterBuilder`

**参数**:

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `idOrIndex` | string \| number | - ID 或索引 |

### find

按回调条件查找第一个条件（过滤或分组），行为与 Array.find 一致

**定义**:

```typescript
find(predicate: (entry: HavingFilterNodeBuilder | HavingGroupBuilder, index: number) => boolean): HavingFilterNodeBuilder | HavingGroupBuilder | undefined
```

**返回**: `HavingFilterNodeBuilder \| HavingGroupBuilder \| undefined`

**参数**:

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `predicate` | (entry: HavingFilterNodeBuilder \| HavingGroupBuilder, index: number) => boolean | - 查找条件 |

### clear

清空所有 Having 过滤条件

**定义**:

```typescript
clear(): this
```

**返回**: `this`

### toJSON

导出完整的 Having 过滤配置

**定义**:

```typescript
toJSON(): VBIHavingGroup
```

**返回**: `VBIHavingGroup`

### observe

监听过滤条件变化，返回取消监听的函数

**定义**:

```typescript
observe(callback: ObserveDeepCallback): () => void
```

**返回**: `() => void`

**参数**:

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `callback` | ObserveDeepCallback | - 回调函数 |

### static isGroup

判断是否为分组节点

**定义**:

```typescript
static isGroup(yMap: Y.Map<any>): boolean
```

**返回**: `boolean`

**参数**:

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `yMap` | Y.Map&lt;any> | - |

### static isNode

判断是否为叶子节点

**定义**:

```typescript
static isNode(yMap: Y.Map<any>): boolean
```

**返回**: `boolean`

**参数**:

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `yMap` | Y.Map&lt;any> | - |