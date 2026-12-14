# QueryMeasureNodeBuilder

度量节点构建器，用于配置单个度量

## 方法

### constructor

**定义**:

```typescript
constructor(yMap: Y.Map<any>)
```

**参数**:

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `yMap` | Y.Map&lt;any> | - |

### getId

获取节点 ID

**定义**:

```typescript
getId(): string
```

**返回**: `string`

### getField

获取字段名

**定义**:

```typescript
getField(): string
```

**返回**: `string`

### setField

设置字段名

**定义**:

```typescript
setField(field: string): this
```

**返回**: `this`

**参数**:

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `field` | string | - 字段名 |

### getAlias

获取显示名称

**定义**:

```typescript
getAlias(): string
```

**返回**: `string`

### getAggregate

获取聚合配置

**定义**:

```typescript
getAggregate(): VBIQueryMeasure['aggregate']
```

**返回**: `VBIQueryMeasure['aggregate']`

### getWhere

获取条件聚合筛选配置

**定义**:

```typescript
getWhere(): VBIWhereGroup | undefined
```

**返回**: `VBIWhereGroup \| undefined`

### setWhere

设置条件聚合筛选配置

**定义**:

```typescript
setWhere(where: VBIWhereGroup): this
```

**返回**: `this`

**参数**:

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `where` | VBIWhereGroup | - 条件筛选组 |

### clearWhere

清除条件聚合筛选配置

**定义**:

```typescript
clearWhere(): this
```

**返回**: `this`

### getSort

获取排序配置

**定义**:

```typescript
getSort(): VBISort | undefined
```

**返回**: `VBISort \| undefined`

### setAlias

设置显示名称

**定义**:

```typescript
setAlias(alias: string): this
```

**返回**: `this`

**参数**:

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `alias` | string | - 显示名称 |

### setSort

设置排序配置

**定义**:

```typescript
setSort(sort: VBISort): this
```

**返回**: `this`

**参数**:

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `sort` | VBISort | - 排序配置 |

### setAggregate

设置聚合函数

**定义**:

```typescript
setAggregate(aggregate: VBIQueryMeasure['aggregate']): this
```

**返回**: `this`

**参数**:

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `aggregate` | VBIQueryMeasure['aggregate'] | - 聚合配置 |

### clearSort

清除排序配置

**定义**:

```typescript
clearSort(): this
```

**返回**: `this`

### toJSON

导出为 JSON

**定义**:

```typescript
toJSON(): TNode
```

**返回**: `TNode`