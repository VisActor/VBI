# @visactor/vseed

## 0.10.2

## 0.10.1

### Patch Changes

- e1d4a0d: fix(vseed): change default data update, enter, and exit animation duration to 300ms with `cubicOut` easing across chart families

## 0.10.0

### Minor Changes

- 1b48cc7: feat(vseed): support semantic `columnWidths` rules (`field`, `columns`, `role`, `width`) across table, pivotTable, and pivot charts

### Patch Changes

- f875ede: fix(vseed): enable `autoWrapText` by default for pivot charts so narrowed row and column headers wrap instead of truncating with ellipsis

## 0.9.0

### Minor Changes

- 731b653: feat: add `waterfall`, `gauge`, and `gaugeSegment` chart types across VSeed, VBI, and Standard practice

## 0.8.0

### Patch Changes

- 43f78a3: fix(vbi,vquery,vseed): fix OR range filters, inclusive date-only bounds, literal substring matching, and VSeed exports/schemas
- b1b9513: feat(vquery): introduce structured VQueryError with code and column metadata; fix(vseed): bundle non-ESM dependencies in dist/esm so Node ESM and Vitest load @visactor/vseed without server.deps.inline

## 0.7.5

## 0.7.4

## 0.7.3

### Patch Changes

- 80b3739: Add reusable table layout, field width, empty-cell text, and label presentation options to VSeed while preserving existing defaults. Add connected dataset source replacement to VQuery and root filter operator accessors to VBI to reduce integration code.

## 0.7.2

### Patch Changes

- e1209c5: Remove heatmap cell hover shadows to prevent cells from briefly disappearing during hover recovery animations. Keep the legacy hoverShadowColor configuration field accepted for compatibility and mark it as deprecated.

## 0.7.1

### Patch Changes

- a17a6d9: Improve chart morph transitions, animation defaults, and data reshaping across VSeed charts.

## 0.7.0

### Minor Changes

- 6e22a80: Add `cornerRadius` to bar, column, histogram, dual-axis, and racing charts, with per-mark rounding enabled by default to support smooth updates.

  `stackCornerRadius` is now a boolean switch for whole-stack clipping. Move numeric or array values previously assigned to `stackCornerRadius` into `cornerRadius`, and set `stackCornerRadius: true` when whole-stack rounding is required. In that mode, `cornerRadius` takes precedence over `barStyle.barRadius`.

## 0.6.5

### Patch Changes

- dc96091: Add coordinate-range area annotations for scatter, line, area, column, bar, box plot, and histogram charts, with explicit axis-boundary values.

## 0.6.4

### Patch Changes

- 405483c: Add static legends and fixed donut center text through composable pipelines. Legend interaction can be disabled without changing existing sizing, spacing or layout. Center titleText/subTitleText fit the inner radius and inherit theme colors. Center text typography, pie geometry and hover, and legend interaction defaults are owned by themes; chart DSLs only need content and explicit overrides. PieStyle follows the existing mark-style naming with pieBorderColor, pieBorderWidth, pieCornerRadius and pieHoverEffect; existing hover enlargement, adaptive borders and chart defaults remain unchanged. Migrate the lightweight dashboard consumer ring to the simplified DSL.
- cdbd9e0: Restore bar stroke clipping for single-series charts, conditional corner styles, and dual-axis bars without configured stack corners. Preserve default rounding on unmatched bars and explicit per-bar corners on matched bars without expanding the rendered bar bounds. Keep moving bars unclipped during moveIn animations.

## 0.6.3

### Patch Changes

- 01aad7a: Use VChart 2.1.7 for native bar geometry across data updates and correct enter/exit animations. Align VBI and component renderer dependencies with this version.

  Compose chart-family animation pipes so `animation.params.update` controls data enter, update, and exit timing without requiring an effect. All durations and loop intervals use milliseconds directly and preserve zero. Custom pipelines should replace the generic `animation` pipe with the corresponding family pipe, such as `columnAnimation` or `lineAreaAnimation`.

  Respect explicit per-bar radii and preserve single-series and moveIn corners. Add serializable `areaStyle.areaGradient` and `barStyle.barGradient`, as boolean switches sharing one fill compiler. Areas fade from transparent at the bottom to their current color at the top; bars fade from zero toward positive or negative values, with direction composed by the chart pipeline. Resolve inherited colors from the encoding so gradients also work in dual-axis series before the color scale is configured.

## 0.6.2

### Patch Changes

- c682743: Generate minimal disabled component specs, reuse axis and legend formatters, and compile unconditional mark styles into base styles. Preserve conditional rule order and keep hover points available when ordinary points are globally hidden. Compose radar curve strategies in the pipeline.

## 0.6.1

### Patch Changes

- db5c30a: Keep dimension-hover points visible when pointStyle.pointVisible is false for line, area, radar, and line/area series in dual-axis charts.

## 0.6.0

## 0.5.7

### Patch Changes

- fix: label\tooltip same encoding err

## 0.5.6

### Patch Changes

- 70d97e5: feat: add sankey and hierarchySankey

## 0.5.5

### Patch Changes

- c3dec4e: Fix dual-axis annotation points with `measureId` so they only generate mark points for the matching measure series.

## 0.5.4

### Patch Changes

- 54b7f82: Add annotation text background theme tokens for padding, border radius, border color, and border width.

## 0.5.3

### Patch Changes

- 54b7f82: Add annotation area theme tokens for area color and opacity.

## 0.5.2

### Patch Changes

- 6bd030c: fix: vscreen animation bug

## 0.5.1

### Patch Changes

- c49b8f8: - Fix stacked annotation difference lines so column charts place totals above or below by sign, and bar charts place them to the right or left by sign.
  - Add annotation theme tokens for line color, line style, line dash, text color, text background color, and text background opacity. These tokens now apply consistently across annotation point, area, line, and difference line defaults.
  - Add configurable annotation difference line styles, including solid, dashed, dotted, and explicit line dash values.
  - Expose and reuse `createSpecifiedForColorMapping()` so custom `colorMapping` definitions can be resolved consistently for chart specs, legends, and derived color value maps.
  - Expose `Builder.getColorValueMap()` to return the final discrete color id to color mapping, including custom themes, custom color schemes, and color mappings. Linear color scales still return `undefined`.

## 0.5.0

### Minor Changes

- adb1d8b: feat: vseed support animation

## 0.4.28

### Patch Changes

- f271ae9: Improve annotation difference line gutter placement with callback-based expandDistance support.

## 0.4.27

### Patch Changes

- 6e299be: Improve annotationDifferenceLine value formatting fallback and add coverage for formatted line annotations

## 0.4.26

### Patch Changes

- 8b330c5: Add regionPadding config for Cartesian chart regions

## 0.4.25

### Patch Changes

- 04cb09c: Add annotation difference line support for bar-like charts

## 0.4.24

## 0.4.23

## 0.4.22

### Patch Changes

- 238fd91: Add token theme feature

## 0.4.21

### Patch Changes

- fix: optimize the pivot table text align in column header

## 0.4.20

### Patch Changes

- dbaada2: fix: textAlign in table and pivotTable

## 0.4.19

## 0.4.18

### Patch Changes

- Add stackCornerRadius show in stack and negative value case

## 0.4.17

### Patch Changes

- Calculate total value into cell progressbar in background, but hide it in pivot

## 0.4.16

### Patch Changes

- fba7871: feat: vtable allow empty dataset

## 0.4.15

### Patch Changes

- fix: ci not working

## 0.4.14

## 0.4.13

### Patch Changes

- Support timeFormat feature in dimesnions

## 0.4.12

### Patch Changes

- release vbi

## 0.4.11

### Patch Changes

- release packages/vbi

## 0.4.10

### Patch Changes

- d42ef8e: feat: release @visactor/vbi

## 0.4.9

### Patch Changes

- Add color scale && barProgress feature in bodyCellStyle

## 0.4.8

### Patch Changes

- Remove dataReshape in pivotTable, support indicatorsAsCol also

## 0.4.7

### Patch Changes

- Support totals in table/pivotTable, support **MeaId** column encoding in pivotTable

## 0.4.6

### Patch Changes

- a266c74: fix: jsdelivr application/node err

## 0.4.5

### Patch Changes

- 9f734d2: feat: remove the useless player in raceLine

## 0.4.4

### Patch Changes

- feat: add raceLine\racePie\raceDonut
- feat: disable player then player encoding is empty

## 0.4.3

### Patch Changes

- Support selector code

## 0.4.2

### Patch Changes

- fix: annotation point stack value err

## 0.4.1

### Patch Changes

- d7c2385: feat: optimize the pivot and combination for hierarchy chart types

## 0.4.0

### Minor Changes

- feat: add three hierarchy char types: sunburst,treeMap,circlePacking

## 0.3.16

### Patch Changes

- e6cf347: feat: add raceScatter,raceBar,raceColumn

## 0.3.15

### Patch Changes

- refactor: add raceColumn, raceBar, raceScatter, remove useless player for other chart types

## 0.3.14

## 0.3.13

### Patch Changes

- feat: optimize player default style

## 0.3.12

### Patch Changes

- fix: player always enable

## 0.3.11

### Patch Changes

- 2955de4: feat: more features in player

## 0.3.10

### Patch Changes

- b2f80d6: feat: add player

## 0.3.9

### Patch Changes

- 74944cc: fix: tooltip conflict with measure encoded as color

## 0.3.8

### Patch Changes

- 04501fd: feat: add page for all chart types

## 0.3.7

### Patch Changes

- fix: document is not defined

## 0.3.6

### Patch Changes

- fix: document error in node

## 0.3.5

### Patch Changes

- fix: document missing in node

## 0.3.4

### Patch Changes

- fix: tooltip clipped

## 0.3.3

### Patch Changes

- fix: tooltip missing color key

## 0.3.2

### Patch Changes

- fix: fix both bar in dualAxis chart

## 0.3.1

### Patch Changes

- chore: upgrade the latest node,pnpm,npm version

## 0.3.0

### Minor Changes

- cef60f2: refactor: remove children in measures and remove dualChartType

## 0.2.9

### Patch Changes

- Fix boxplot bugs

## 0.2.8

### Patch Changes

- Update vchart version by boxplot fix and style update

## 0.2.7

### Patch Changes

- Fix multi measure encoding bug && output runningConfig in spec && other common bugFix

## 0.2.6

## 0.2.5

## 0.2.4

## 0.2.3

### Patch Changes

- Update vchart&vtable&vutils version, fix bugs

## 0.2.2

### Patch Changes

- Fix some bugs

## 0.2.1

### Patch Changes

- Access boxplot new feature with vchart new version, fix some boxplot/regressionLine bug

## 0.2.0

### Minor Changes

- da56b25: Bugfix of boxplot / historgram / pivot dimesnionLinkage + update default theme config

## 0.1.51

### Patch Changes

- fix: fix bug of annotationPoint

## 0.1.50

## 0.1.49

## 0.1.48

## 0.1.47

## 0.1.46

## 0.1.45

### Patch Changes

- fix: fix style about annotaions

## 0.1.44

### Patch Changes

- 0365643: Fix some bugs

## 0.1.43

### Patch Changes

- 8c29ce5: fix: ommit unless measure ids

## 0.1.42

### Patch Changes

- feat: support `splitLine` of line/area chart

## 0.1.41

### Patch Changes

- feat: add `regressionLine` to vseed

## 0.1.40

### Patch Changes

- fix: fix minSize of PivotChart

## 0.1.39

### Patch Changes

- fix: fix width of columnHeader in pivotChart and pivotTable

## 0.1.38

### Patch Changes

- fix: fix `stackCornerRadius` of dualAxis chart and add config of pivotchart

## 0.1.37

### Patch Changes

- feat: add `barMaxWidth` and `barGapInGroup`, and `labelStroke`

## 0.1.36

### Patch Changes

- e8027fb: fix: fix error of `barStyle`

## 0.1.35

### Patch Changes

- 67316e6: fix: fix bug about legends in pie/funnel

## 0.1.34

## 0.1.33

### Patch Changes

- 7f62f8b: fix: fix theme of annotaion and crosshair

## 0.1.32

### Patch Changes

- 4193252: feat: update theme about annotation

## 0.1.31

### Patch Changes

- 264c43b: fix: fix header of pivot table

## 0.1.30

### Patch Changes

- feat: pivot chart theme and one measure name

## 0.1.29

## 0.1.28

### Patch Changes

- feat: add package vquery

## 0.1.27

### Patch Changes

- be843e0: feat: add default dimension encoding for label
- a41f30b: feat: add showDimension in label
- 1d77977: feat: optimize the group paralell only has one measure name
- 2ddda7f: feat: add string equal for =, accurate equak for == in selector
- 40971c8: fix: dim label display error
- 2e01a77: feat: hide scatter measure value label in default

## 0.1.26

### Patch Changes

- a05daa3: break change: getColorItems return object array, each has id and alias.

## 0.1.25

### Patch Changes

- ac2b2e7: fix: line style error in pivot line

## 0.1.24

### Patch Changes

- 56cab1e: fix: heatmap render error
- e683f39: fix: percent auto formatter error

## 0.1.23

### Patch Changes

- c07eea4: fix: linear color encoding should not fold measures
- c9da8cf: fix: percent linear axis label format not working with autoFormat

## 0.1.22

### Patch Changes

- fc513d1: feat: remove pivot indicator name in pie\donut\rose\roseParallel\funnel\radar
- 23b9d1c: fix: lineSmooth error in radar chart
- 23b9d1c: feat: add default sizeRange for scatter
- ff4b333: fix: bottom line missing in combination pie
- 23b9d1c: fix: remove useless color type in heatmap and funnel

## 0.1.21

### Patch Changes

- fix: band error in dualAxis
- fix: annotation text missing in bottom

## 0.1.20

### Patch Changes

- feat: test publish

## 0.1.19

### Patch Changes

- feat: optimize pivot table style
- fix: color linear style
- feat: add labelLayout for pie

## 0.1.18

### Patch Changes

- fix: parallel chart error
- fix: no need rose axis

## 0.1.17

### Patch Changes

- feat: add encoding size
- fix: useGrouping missing in format

## 0.1.16

### Patch Changes

- feat: optimize the error info
- feat: optimize pivot table with only dimensions
- fix: same alias error

## 0.1.15

### Patch Changes

- feat: add label and y foramt

## 0.1.14

### Patch Changes

- feat: add label features

## 0.1.13

### Patch Changes

- feat: add label encoding for all chart types

## 0.1.12

### Patch Changes

- feat: replace null to undefined in config
- feat: optimize the detail encoding with color, in column\bar\rose
- feat: add x axis in dual axis

## 0.1.11

### Patch Changes

- feat: empty group id for default group
- feat: add encoding for measures and dimensions
- fix: empty mark style not working for linear color

## 0.1.10

### Patch Changes

- feat: remove tooltip in foldMeasures

## 0.1.9

### Patch Changes

- fix: i18n not working
- feat: rslib with bundle less
- feat: change the dist with esm,cjs,umd

## 0.1.8

### Patch Changes

- feat: optimize the default encoding
- feat: normalizeMeasureTree
- feat: auto push git tag when release

## 0.1.7

### Patch Changes

- feat: optimize encoding

## 0.1.6

### Patch Changes

- feat: add row and column encoding for all chart types
- feat: optimize the default encoding for all chart types

## 0.1.5

### Patch Changes

- feat: add color encoding for all chart types
- fix: all chart default encoding error

## 0.1.4

### Patch Changes

- feat: add encoding for measures and dimensions
- break changes: optimize the default encoding for all chart types

## 0.1.3

### Patch Changes

- feat: add measure encoding for all charts

## 0.1.2

### Patch Changes

- feat: add linear color for encoding

## 0.1.1

### Patch Changes

- - docs: update docs for encoding
  - feat: optimize the default x,y,color,detail of encoding
  - fix: bad cases in encoding

## 0.1.0

### Minor Changes

break changes:

- remove areaRange
- remove groupId in dataset
- remove groupColor in dataset
- rewrite scatter chart
- rewrite all the dataReshape

features:

- add encoding for all chart types

## 0.0.40

### Patch Changes

- - feat: number dim to string
  - fix: optimize the view in column parallel with same dimensions

## 0.0.39

### Patch Changes

- fix: 35/42 issues

## 0.0.38

### Patch Changes

- fix: 30/42 issues

## 0.0.37

### Patch Changes

- fix: 13/33 issues

## 0.0.36

### Patch Changes

- feat: optimize the override theme config

## 0.0.35

### Patch Changes

- feat: optimize the dual axis

## 0.0.34

### Patch Changes

- feat: add dual axis

## 0.0.33

### Patch Changes

- feat: allow empty dimensions and measures

## 0.0.32

### Patch Changes

- fix: annotation default style
- docs: more comments in annotation for llm
- fix: legend max size err

## 0.0.31

### Patch Changes

- fix: optimize the ui and style

## 0.0.30

### Patch Changes

- fix: selector relation ship err

## 0.0.29

### Patch Changes

- feat: optimize pipeline register

## 0.0.28

### Patch Changes

- feat: remove d3 color

## 0.0.27

### Patch Changes

- fix: zod types err

## 0.0.26

### Patch Changes

- fix: same alias error in parallel chart

## 0.0.25

### Patch Changes

- feat: add heatmap
- feat: optimize the zero dimensions style in line\area chart
- fix: stroke error in pie and donut
- feat: optimize the linear color in funnel

## 0.0.24

### Patch Changes

- feat: add radar chart

## 0.0.23

### Patch Changes

- feat: add area range and update spec api

## 0.0.22

### Patch Changes

- feat: add axis sort and legend sort

## 0.0.21

### Patch Changes

- feat: add table and pivot table

## 0.0.20

### Patch Changes

- feat: add table and pivot table

## 0.0.19

### Patch Changes

- breaking-change:

  - theme, move all base config(color, legend, label, tooltip, backgroundColor) to config
  - format, remove round, decimalPlaces

  feat:

  - num format add fractionDigits, significantDigits, roundingPriority,roundingMode
  - linear log and log base

## 0.0.18

### Patch Changes

- fix: data reshape err

## 0.0.17

### Patch Changes

- feat: add scatter, donut, funnel
- feat: optimize line sort
- feat: optimize color mapping

## 0.0.16

### Patch Changes

- feat: add rose roseParallel donut

## 0.0.15

### Patch Changes

- feat: add zVSeed

## 0.0.14

### Patch Changes

- feat: allow same alias
- feat: legend label format
- fix: alias missing error
- docs: optimize guide

## 0.0.13

### Patch Changes

- feat: auto format
- feat: i18n and locale in vseed

## 0.0.12

### Patch Changes

- feat: add measure format
- feat: optimize light and dark theme
- feat: add line style
- feat: add area style
- feat: add point style
- feat: optimize line and bar hover style
- docs: demos for new features

## 0.0.11

### Patch Changes

- feat: add annotation line
- feat: add annotation area
- docs: optimize the guide and demos

## 0.0.10

### Patch Changes

- feat: add annotation point

## 0.0.9

### Patch Changes

- feat: add bar style
- feat: optimize legend
- feat: optimize theme

## 0.0.8

### Patch Changes

- feat: add x and y axis

## 0.0.7

### Patch Changes

- feat: add pie chart

## 0.0.6

### Patch Changes

- feat: combination chart

## 0.0.5

### Patch Changes

- feat: add theme and base config

## 0.0.4

### Patch Changes

- feat: theme and base config

## 0.0.3

### Patch Changes

- release 0.0.3

## 0.0.2

### Patch Changes

- feat: add column and bar chart

## 0.0.1

### Patch Changes

- test release
