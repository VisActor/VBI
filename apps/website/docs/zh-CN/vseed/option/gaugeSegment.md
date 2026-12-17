# GaugeSegment

:::info{title=推荐}
\- 推荐字段配置: `1`个指标, `0`~`1`个维度

\- 支持数据重塑: 至少`1`个指标, `0`个维度

:::

:::info{title=编码映射}
分段仪表盘支持以下视觉通道:

`value`  : 目标值通道, 决定各分段的数值大小与中心汇总值

`min`    : 最小值通道, 可选, 动态指定表盘刻度下限

`max`    : 最大值通道, 可选, 动态指定表盘刻度上限（设置后展示剩余轨道与指针）

`color`  : 颜色/分段通道, 支持维度（离散分段配色）或指标（连续色阶）

`detail` : 细分通道, 支持维度或指标

`tooltip`: 提示通道, 鼠标悬停时展示额外信息

`row`/`column`: 行/列透视通道, 自动渲染为多仪表盘矩阵

:::

:::note{title=描述}
分段仪表盘，默认按维度/多指标沿单条半圆弧首尾分段展示构成占比与累计进度；亦可通过 segments 显式配置固定阈值色带区间

适用场景:

\- 按维度拆分的单环分段构成占比与目标对比

\- 系统健康度、SLA 与自定义阈值区间监控

\- 结合行/列透视展示多分组分段仪表盘矩阵

:::

:::warning{title=Warning}
数据要求:

\- 至少1个数值字段（指标）

\- 默认完全由数据与主题色板驱动分段；仅在显式配置 `segments` 时渲染固定阈值色带

:::


## chartType

**Type:** `"gaugeSegment"`

:::note{title=描述}
分段仪表盘，用于展示核心指标在阈值色带区间中的状态

:::

**示例**
'gaugeSegment'




## dataset

**Type:** `Record[]`

:::note{title=描述}
符合TidyData规范且已聚合的数据集

:::

**示例**
[{name: '系统健康度', score: 84}]




## dimensions

**Type:** `GaugeDimension[] | undefined`

:::note{title=描述}
分段仪表盘维度配置，可用于类目名称、提示或行/列透视拆分多个仪表盘

:::

**示例**
[{id: 'name', alias: '指标'}]




### id

**Type:** `string`

:::note{title=描述}
维度对应的字段id

:::

### alias

**Type:** `string | undefined`

:::note{title=描述}
维度别名

:::

### timeFormat

**Type:** `TimeFormat | undefined`

:::note{title=描述}
维度时间格式化配置

:::


#### type

**Type:** `"year" | "quarter" | "month" | "week" | "day" | "hour" | "minute" | "second"`

:::note{title=描述}
时间粒度，决定日期展示精度

:::

### encoding

**Type:** `"color" | "detail" | "tooltip" | "row" | "column" | undefined`

:::note{title=描述}
维度映射的通道

\- color: 映射到颜色/名称通道

\- detail: 映射到细分通道

\- tooltip: 映射到提示通道

\- row: 映射到行透视通道

\- column: 映射到列透视通道

:::


## measures

**Type:** `GaugeSegmentMeasure[] | undefined`

:::note{title=描述}
分段仪表盘指标配置，默认映射到 value 通道；支持通过 min / max 通道动态绑定表盘量程

:::

**示例**
[{id: 'score', alias: '评分'}]




### id

**Type:** `string`

:::note{title=描述}
指标id, 不能重复

:::

### alias

**Type:** `string | undefined`

:::note{title=描述}
指标别名, 允许重复, 未填写时, alias 为 id

:::

### autoFormat

**Type:** `boolean | undefined`

:::note{title=描述}
自动数值格式化，默认开启，优先级最高

当 autoFormat=true 时，会覆盖 numFormat 的所有配置

开启后，图表的数据标签、提示信息会根据指标数值和语言环境自动选择合适的格式化方式

格式化规则：十进制数值，开启 compact notation，最小0位小数，最大2位小数，自动四舍五入，使用浏览器提供的 Intl.NumberFormat 实现

例如:

\- locale为zh\-CN: 749740.264 → 74.45万

\- locale为en\-US: 749740.264 → 744.5K

:::

### numFormat

**Type:** `NumFormat | undefined`

:::note{title=描述}
自定义指标的数值格式化，会自动应用于 label、tooltip

注意：若要使用自定义格式化，必须显式设置 autoFormat=false，否则 autoFormat 会覆盖此配置

:::


#### type

**Type:** `"number" | "percent" | "permille" | "scientific" | undefined`

:::note{title=描述}
数字格式化类型, 支持数值(十进制)、百分比(%)、千分比(‰)、科学计数法

:::

#### ratio

**Type:** `number | undefined`

:::note{title=描述}
数值格式化比例, 不能为0

:::

**示例**
\- 100000 转换为 10万, ratio:10000, symbol:"万"
\- 100000 转换为 10K, ratio:1000, symbol:"K"



#### symbol

**Type:** `string | undefined`

:::note{title=描述}
数值格式化符号, 例如%、‰

:::

**示例**
\- 100000 转换为 10万, ratio:10000, symbol:"万"
\- 100000 转换为 10K, ratio:1000, symbol:"K"



#### thousandSeparator

**Type:** `boolean | undefined`

:::note{title=描述}
数值格式化千分位分隔符

:::

#### suffix

**Type:** `string | undefined`

:::note{title=描述}
数值格式化后缀

:::

#### prefix

**Type:** `string | undefined`

:::note{title=描述}
数值格式化前缀

:::

#### fractionDigits

**Type:** `number | undefined`

:::note{title=描述}
数值格式化小数位, 使用浏览器提供的 Intl.NumberFormat 中的 minimumFractionDigits 和 maximumFractionDigits 进行格式化, 优先级低于 significantDigits

:::

**示例**
\- 1234.5678 转换为 1235, fractionDigits:0 (roundingMode:halfCeil)
\- 1234.5678 转换为 1234.6, fractionDigits:1 (roundingMode:halfCeil)
\- 1234.5678 转换为 1234.57, fractionDigits:2 (roundingMode:halfCeil)
\- 1234.5678 转换为 1230.568, fractionDigits:3 (roundingMode:halfCeil)
\- 1234.5678 转换为 1234.5678, fractionDigits:4 (roundingMode:halfCeil)
\- 1234.5678 转换为 1234.56780, fractionDigits:5 (roundingMode:halfCeil)



#### significantDigits

**Type:** `number | undefined`

:::note{title=描述}
数值格式化有效位, 使用浏览器提供的 Intl.NumberFormat 中的 minimumSignificantDigits 和 maximumSignificantDigits 进行格式化, 优先级高于 fractionDigits

:::

**示例**
\- 1234.5678 转换为 1000, significantDigits:1
\- 1234.5678 转换为 1200, significantDigits:2
\- 1234.5678 转换为 1230, significantDigits:3
\- 1234.5678 转换为 1234, significantDigits:4
\- 1234.5678 转换为 1234.6, significantDigits:5 (roundingMode:halfCeil)
\- 1234.5678 转换为 1234.57, significantDigits:6 (roundingMode:halfCeil)
\- 1234.5678 转换为 1234.568, significantDigits:7 (roundingMode:halfCeil)
\- 1234.5678 转换为 1234.5678, significantDigits:8 (roundingMode:halfCeil)



#### roundingPriority

**Type:** `"morePrecision" | "lessPrecision" | undefined`

:::note{title=描述}
数值格式化舍入优先级, 处理同时设置了 significantDigits 和 fractionDigits 时的舍入优先级, 使用浏览器提供的 Intl.NumberFormat 进行格式化, 规则同 Intl.NumberFormat 中的 roundingPriority

:::

**示例**
\- 1234.5678 转换为 1230, significantDigits:3 (roundingPriority:lessPrecision)
\- 1234.5678 转换为 1234.5678, significantDigits:3 (roundingPriority:morePrecision)



#### roundingMode

**Type:** `"floor" | "ceil" | "expand" | "trunc" | "halfCeil" | "halfFloor" | "halfExpand" | "halfTrunc" | "halfEven" | undefined`

:::note{title=描述}
数值格式化舍入模式, 使用浏览器提供的 Intl.NumberFormat 进行格式化, 规则同 Intl.NumberFormat 中的 roundingMode

:::

### format

**Type:** `NumFormat | undefined`


#### type

**Type:** `"number" | "percent" | "permille" | "scientific" | undefined`

:::note{title=描述}
数字格式化类型, 支持数值(十进制)、百分比(%)、千分比(‰)、科学计数法

:::

#### ratio

**Type:** `number | undefined`

:::note{title=描述}
数值格式化比例, 不能为0

:::

**示例**
\- 100000 转换为 10万, ratio:10000, symbol:"万"
\- 100000 转换为 10K, ratio:1000, symbol:"K"



#### symbol

**Type:** `string | undefined`

:::note{title=描述}
数值格式化符号, 例如%、‰

:::

**示例**
\- 100000 转换为 10万, ratio:10000, symbol:"万"
\- 100000 转换为 10K, ratio:1000, symbol:"K"



#### thousandSeparator

**Type:** `boolean | undefined`

:::note{title=描述}
数值格式化千分位分隔符

:::

#### suffix

**Type:** `string | undefined`

:::note{title=描述}
数值格式化后缀

:::

#### prefix

**Type:** `string | undefined`

:::note{title=描述}
数值格式化前缀

:::

#### fractionDigits

**Type:** `number | undefined`

:::note{title=描述}
数值格式化小数位, 使用浏览器提供的 Intl.NumberFormat 中的 minimumFractionDigits 和 maximumFractionDigits 进行格式化, 优先级低于 significantDigits

:::

**示例**
\- 1234.5678 转换为 1235, fractionDigits:0 (roundingMode:halfCeil)
\- 1234.5678 转换为 1234.6, fractionDigits:1 (roundingMode:halfCeil)
\- 1234.5678 转换为 1234.57, fractionDigits:2 (roundingMode:halfCeil)
\- 1234.5678 转换为 1230.568, fractionDigits:3 (roundingMode:halfCeil)
\- 1234.5678 转换为 1234.5678, fractionDigits:4 (roundingMode:halfCeil)
\- 1234.5678 转换为 1234.56780, fractionDigits:5 (roundingMode:halfCeil)



#### significantDigits

**Type:** `number | undefined`

:::note{title=描述}
数值格式化有效位, 使用浏览器提供的 Intl.NumberFormat 中的 minimumSignificantDigits 和 maximumSignificantDigits 进行格式化, 优先级高于 fractionDigits

:::

**示例**
\- 1234.5678 转换为 1000, significantDigits:1
\- 1234.5678 转换为 1200, significantDigits:2
\- 1234.5678 转换为 1230, significantDigits:3
\- 1234.5678 转换为 1234, significantDigits:4
\- 1234.5678 转换为 1234.6, significantDigits:5 (roundingMode:halfCeil)
\- 1234.5678 转换为 1234.57, significantDigits:6 (roundingMode:halfCeil)
\- 1234.5678 转换为 1234.568, significantDigits:7 (roundingMode:halfCeil)
\- 1234.5678 转换为 1234.5678, significantDigits:8 (roundingMode:halfCeil)



#### roundingPriority

**Type:** `"morePrecision" | "lessPrecision" | undefined`

:::note{title=描述}
数值格式化舍入优先级, 处理同时设置了 significantDigits 和 fractionDigits 时的舍入优先级, 使用浏览器提供的 Intl.NumberFormat 进行格式化, 规则同 Intl.NumberFormat 中的 roundingPriority

:::

**示例**
\- 1234.5678 转换为 1230, significantDigits:3 (roundingPriority:lessPrecision)
\- 1234.5678 转换为 1234.5678, significantDigits:3 (roundingPriority:morePrecision)



#### roundingMode

**Type:** `"floor" | "ceil" | "expand" | "trunc" | "halfCeil" | "halfFloor" | "halfExpand" | "halfTrunc" | "halfEven" | undefined`

:::note{title=描述}
数值格式化舍入模式, 使用浏览器提供的 Intl.NumberFormat 进行格式化, 规则同 Intl.NumberFormat 中的 roundingMode

:::

### encoding

**Type:** `"value" | "color" | "detail" | "tooltip" | "min" | "max" | undefined`

:::note{title=描述}
分段仪表盘指标映射的通道

\- value: 映射到仪表盘目标值通道

\- min: 映射到仪表盘最小值通道

\- max: 映射到仪表盘最大值通道

\- detail: 映射到细分通道

\- color: 映射到连续色阶颜色通道

\- tooltip: 映射到提示通道

:::

### parentId

**Type:** `string | undefined`

:::note{title=描述}
以扁平的指标配置形式, 构建树形指标组, parentId指向父级指标组的id, 用于构建指标树

:::

:::tip{title=Tip}
指标树的配置存在两种形式, 方式一是直接配置带children的指标树, 方式二是配置parentId的扁平指标列表, 两种方式不能同时配置

:::


## page

**Type:** `Page | undefined`

:::note{title=描述}
分页配置

:::


### field

**Type:** `string`

:::note{title=描述}
分页字段, 用于指定分页的字段名, 必须是维度

:::

### currentValue

**Type:** `string`

:::note{title=描述}
当前分页值, 用于指定当前分页的依据值

:::

**示例**
'2023\-01\-01'




## backgroundColor

**Type:** `BackgroundColor`

:::note{title=描述}
图表背景颜色，默认透明

:::


## color

**Type:** `Color | undefined`

:::note{title=描述}
颜色配置

:::


### colorScheme

**Type:** `string[] | undefined`

:::note{title=描述}
离散颜色配色方案, 颜色配色方案用于定义图表中不同元素的颜色

:::

**示例**
['#FFCDD2,#F8BBD0,#E1BEE7,#D1C4E9,#C5CAE9,#BBDEFB,#B3E5FC,#B2EBF2,#B2DFDB,#C8E6C9,#DCEDC8,#F0F4C3,#FFF9C4,#FFECB3,#FFE0B2']



### linearColorScheme

**Type:** `string[] | undefined`

:::note{title=描述}
线性渐变颜色配色方案, 线性渐变颜色配色方案用于定义图表中不同元素的颜色

:::

**示例**
['#FFCDD2, #F8BBD0]



### colorMapping

**Type:** `Record<string, string> | undefined`

:::note{title=描述}
颜色映射, 颜色映射用于将数据值映射到具体的颜色

:::

**示例**
{
 'profit': 'red',
 'sales': 'blue',
}



### positiveColor

**Type:** `string | undefined`

:::note{title=描述}
正负颜色配置, 用于定义图表中正值的颜色

:::

### negativeColor

**Type:** `string | undefined`

:::note{title=描述}
正负颜色配置, 用于定义图表中负值的颜色

:::


## legend

**Type:** `Legend | undefined`

:::note{title=描述}
离散图例配置（数据驱动多段构成时自动生效）

:::


### enable

**Type:** `boolean | undefined`

:::note{title=描述}
图例功能是否开启

:::

**示例**
enable: true



### interactive

**Type:** `boolean | undefined`

:::note{title=描述}
离散图例是否允许悬停、选择、聚焦和数据筛选。false 时仅说明分类。

:::

### border

**Type:** `boolean | undefined`

:::note{title=描述}
图例边框是否开启

:::

:::warning{title=Warning}
仅离散图例生效

:::

**示例**
border: true



### labelColor

**Type:** `string | undefined`

:::note{title=描述}
图例字体颜色

:::

### pagerIconColor

**Type:** `string | undefined`

:::note{title=描述}
分页器icon颜色

:::

### pagerIconDisableColor

**Type:** `string | undefined`

:::note{title=描述}
分页器icon置灰颜色

:::

### labelFontSize

**Type:** `number | undefined`

:::note{title=描述}
图例字体大小

:::

**示例**
labelFontSize: 10



### labelFontColor

**Type:** `string | undefined`

:::note{title=描述}
图例字体颜色

:::

### labelFontWeight

**Type:** `string | number | undefined`

:::note{title=描述}
图例字体粗细

:::

**示例**
labelFontWeight: 400



### shapeType

**Type:** `"circle" | "cross" | "diamond" | "square" | "arrow" | "arrow2Left" | "arrow2Right" | "wedge" | "thinTriangle" | "triangle" | "triangleUp" | "triangleDown" | "triangleRight" | "triangleLeft" | "stroke" | "star" | "wye" | "rect" | "arrowLeft" | "arrowRight" | "rectRound" | "roundLine" | undefined`

:::note{title=描述}
图例形状

:::

:::warning{title=Warning}
仅离散图例生效

:::

**示例**
shapeType: 'circle'



### position

**Type:** `"left" | "leftTop" | "leftBottom" | "lt" | "lb" | "top" | "topLeft" | "topRight" | "tl" | "tr" | "right" | "rightTop" | "rightBottom" | "rt" | "rb" | "bottom" | "bottomLeft" | "bottomRight" | "bl" | "br" | undefined`

:::note{title=描述}
图例位置

:::

**示例**
position: 'rightTop'



### maxSize

**Type:** `number | undefined`

:::note{title=描述}
存在大量图例时, 最大列数 或 图例最大行数

如果position为水平方向(bottom, bottomLeft, bottomRight, bl, br, top, topLeft, topRight, tl, tr), maxSize控制显示的列数

如果position为垂直方向(left, leftTop, leftBottom, lt, lb, right, rightTop, rightBottom, rt, rb), maxSize控制显示的行数

:::

:::warning{title=Warning}
仅离散图例生效

:::

**示例**
maxSize: 2




## min

**Type:** `number | undefined`

:::note{title=描述}
仪表盘刻度最小值；未指定时优先读取 min 通道，否则默认为 0（若数据为负则自动向下适配）

:::


## max

**Type:** `number | undefined`

:::note{title=描述}
仪表盘刻度最大值；未指定时优先读取 max 通道，否则根据数据量级与 segments 上限自动适配

:::


## segments

**Type:** `{ value: number; color?: string | null | undefined; label?: string | null | undefined; }[] | undefined`

:::note{title=描述}
显式阈值分段区间配置；未配置时完全按数据维度/指标自动分段

:::

**示例**
[{value: 60, color: '#ED8888', label: '告警'}, {value: 80, color: '#F9DF90', label: '预警'}, {value: 100, color: '#4EC0B3', label: '健康'}]




## padAngle

**Type:** `number | undefined`

:::note{title=描述}
分段之间的间隔角度（单位：度）

:::


## roundCap

**Type:** `boolean | undefined`

:::note{title=描述}
分段弧两端是否采用圆角端点

:::


## cornerRadius

**Type:** `number | undefined`

:::note{title=描述}
分段弧圆角半径

:::


## outerRadius

**Type:** `number | undefined`

:::note{title=描述}
外半径，取值范围 (0, 1]

:::


## innerRadius

**Type:** `number | undefined`

:::note{title=描述}
内半径，取值范围 [0, outerRadius)

:::


## startAngle

**Type:** `number | undefined`

:::note{title=描述}
仪表盘起始角度（单位：度）

:::


## endAngle

**Type:** `number | undefined`

:::note{title=描述}
仪表盘结束角度（单位：度）

:::


## pointer

**Type:** `{ enable?: boolean | null | undefined; width?: number | null | undefined; height?: number | null | undefined; color?: string | null | undefined; stroke?: string | null | undefined; } | undefined`

:::note{title=描述}
指针配置

:::


## track

**Type:** `{ enable?: boolean | null | undefined; color?: string | null | undefined; opacity?: number | null | undefined; } | undefined`

:::note{title=描述}
背景轨道配置

:::


## axis

**Type:** `{ enable?: boolean | null | undefined; nice?: boolean | null | undefined; zero?: boolean | null | undefined; tickCount?: number | null | undefined; tick?: { enable?: boolean | null | undefined; tickColor?: string | null | undefined; tickSize?: number | null | undefined; } | null | undefined; subTick?: { enable?: boolean | null | undefined; tickCount?: number | null | undefined; tickSize?: number | null | undefined; } | null | undefined; label?: { enable?: boolean | null | undefined; labelColor?: string | null | undefined; labelFontSize?: number | null | undefined; } | null | undefined; autoFormat?: boolean | null | undefined; numFormat?: { type?: "number" | "percent" | "permille" | "scientific" | undefined; ratio?: number | undefined; symbol?: string | undefined; thousandSeparator?: boolean | undefined; prefix?: string | undefined; suffix?: string | undefined; fractionDigits?: number | undefined; significantDigits?: number | undefined; roundingPriority?: "morePrecision" | "lessPrecision" | undefined; roundingMode?: "floor" | "ceil" | "expand" | "trunc" | "halfCeil" | "halfFloor" | "halfExpand" | "halfTrunc" | "halfEven" | undefined; } | null | undefined; } | undefined`

:::note{title=描述}
极坐标刻度轴配置

:::


## centerText

**Type:** `{ enable?: boolean | null | undefined; titleText?: string | number | null | undefined; subTitleText?: string | number | null | undefined; } | undefined`

:::note{title=描述}
中心指标文本配置；默认自动展示格式化后的当前数值与指标名称，支持悬停联动更新，可通过 enable: false 关闭

:::


## regionPadding

**Type:** `RegionPadding | undefined`

:::note{title=描述}
绘图区内边距

:::


### top

**Type:** `number | undefined`

### right

**Type:** `number | undefined`

### bottom

**Type:** `number | undefined`

### left

**Type:** `number | undefined`


## tooltip

**Type:** `Tooltip | undefined`

:::note{title=描述}
提示信息配置

:::


### enable

**Type:** `false | true`

:::note{title=描述}
提示信息功能是否开启

:::


## animation

**Type:** `PieLikeAnimation | undefined`

:::note{title=描述}
动画配置

:::


### enable

**Type:** `boolean | undefined`

:::note{title=描述}
是否启用饼图/环图/玫瑰图动画

:::

### params

**Type:** `PieLikeAnimationParams | undefined`

:::note{title=描述}
饼图/环图/玫瑰图动画参数

:::


#### appear

**Type:** `PieLikeAppearAnimation | undefined`

:::note{title=描述}
饼图/环图/玫瑰图入场动画配置

:::


##### effects

**Type:** `("radial" | "scale")[] | undefined`

:::note{title=描述}
饼图/环图/玫瑰图入场效果，支持径向和缩放动画

:::

##### enable

**Type:** `boolean | undefined`

:::note{title=描述}
是否启用当前动画阶段

:::

##### ease

**Type:** `string | undefined`

:::note{title=描述}
动画缓动函数

:::

##### duration

**Type:** `number | undefined`

:::note{title=描述}
动画时长，单位为毫秒；数据更新阶段默认 1000 毫秒，0 表示立即完成

:::

##### color

**Type:** `string | undefined`

:::note{title=描述}
动画高亮或氛围颜色

:::

#### update

**Type:** `PieLikeUpdateAnimation | undefined`

:::note{title=描述}
饼图/环图/玫瑰图数据进入、更新、退出的共同动画配置

:::


##### effects

**Type:** `"radial"[] | undefined`

:::note{title=描述}
饼图/环图/玫瑰图更新效果，支持径向动画

:::

##### enable

**Type:** `boolean | undefined`

:::note{title=描述}
是否启用当前动画阶段

:::

##### ease

**Type:** `string | undefined`

:::note{title=描述}
动画缓动函数

:::

##### duration

**Type:** `number | undefined`

:::note{title=描述}
动画时长，单位为毫秒；数据更新阶段默认 1000 毫秒，0 表示立即完成

:::

##### color

**Type:** `string | undefined`

:::note{title=描述}
动画高亮或氛围颜色

:::

#### loop

**Type:** `PieLikeAnimationLoop | undefined`

:::note{title=描述}
饼图/环图/玫瑰图循环动画配置

:::


##### enable

**Type:** `boolean | undefined`

:::note{title=描述}
是否启用循环动画

:::

##### interval

**Type:** `number | undefined`

:::note{title=描述}
循环动画间隔，单位为毫秒

:::

##### loop

**Type:** `PieLikeLoopAnimation | undefined`

:::note{title=描述}
饼图/环图/玫瑰图循环动画配置

:::


###### effects

**Type:** `PieLikeLoopEffect[] | undefined`

:::note{title=描述}
饼图/环图/玫瑰图循环效果

:::

###### enable

**Type:** `boolean | undefined`

:::note{title=描述}
是否启用当前动画阶段

:::

###### ease

**Type:** `string | undefined`

:::note{title=描述}
动画缓动函数

:::

###### duration

**Type:** `number | undefined`

:::note{title=描述}
动画时长，单位为毫秒；数据更新阶段默认 1000 毫秒，0 表示立即完成

:::

###### color

**Type:** `string | undefined`

:::note{title=描述}
动画高亮或氛围颜色

:::

##### atmosphere

**Type:** `NoEffectAtmosphereConfig | undefined`

:::note{title=描述}
饼图/环图/玫瑰图氛围动画配置

:::


###### ease

**Type:** `string | undefined`

:::note{title=描述}
氛围动画缓动函数

:::

###### color

**Type:** `string | undefined`

:::note{title=描述}
氛围动画颜色

:::

### morph

**Type:** `boolean | undefined`

:::note{title=描述}
是否启用图表切换形变动画，默认开启；关闭后保留普通入场和数据更新动画

:::


## dimensionLinkage

**Type:** `DimensionLinkage | undefined`

:::note{title=描述}
透视/组合图表维度联动配置



透视图表维度联动配置

:::


### enable

**Type:** `false | true`

:::note{title=描述}
是否开启透视图表维度联动

:::

### showTooltip

**Type:** `boolean | undefined`

:::note{title=描述}
是否显示所有维度对应子图表的Tooltip提示信息

:::

### showLabel

**Type:** `boolean | undefined`

:::note{title=描述}
是否显示crosshair 对应的标签

:::


## columnWidths

**Type:** `ColumnWidths | undefined`

:::note{title=描述}
自定义列宽配置（支持按字段 ID、指标名称行表头及透视展开列路径设置列宽，单位 px）



表格、透视表与透视图通用的语义化列宽配置

:::


### byField

**Type:** `Record<string, number> | undefined`

:::note{title=描述}
按字段唯一 ID 配置列宽（单位 px）：

\- 普通表：作用于任意维度或指标列

\- 透视表：作用于行维度列、列维度列及指标默认列宽

\- 透视图：作用于行维度列

:::

### indicatorHeaderWidth

**Type:** `number | undefined`

:::note{title=描述}
透视表或透视图中虚拟「指标名称」行表头列宽（单位 px）

:::

### byPath

**Type:** `ColumnWidthByPath[] | undefined`

:::note{title=描述}
透视表或透视图中按列维度展开后的单列宽度覆盖

:::


#### path

**Type:** `ColumnWidthPathItem[]`

:::note{title=描述}
列路径

:::


##### dimensionId

**Type:** `string`

:::note{title=描述}
维度字段 ID

:::

##### value

**Type:** `string | number`

:::note{title=描述}
维度原始值

:::

##### measureId

**Type:** `string`

:::note{title=描述}
指标字段 ID

:::

#### width

**Type:** `number`

:::note{title=描述}
列宽，单位 px

:::


## theme

**Type:** `Theme | undefined`

:::note{title=描述}
主题配置



主题



内置 light、dark 两种主题, 新的主题可以通过registerTheme自定义主题.

:::


### length

**Type:** `number`

### brand

**Type:** `brand`


## locale

**Type:** `"zh-CN" | "en-US" | "ja-JP" | "de-DE" | "id-ID" | "fr-FR" | "ko-KR" | "vi-VN" | undefined`

:::note{title=描述}
图表语言配置

:::

