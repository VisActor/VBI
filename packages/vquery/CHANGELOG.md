# @visactor/vquery

## 0.10.2

## 0.10.1

## 0.10.0

## 0.9.0

## 0.8.0

### Minor Changes

- 7983f53: feat(vbi,vquery): add calculation styling, conditional measure.where, non-table detail mode, static metadata & schema exports, atomic builder APIs, and zero-serialization VQuery loading
- b1b9513: feat(vquery): introduce structured VQueryError with code and column metadata; fix(vseed): bundle non-ESM dependencies in dist/esm so Node ESM and Vitest load @visactor/vseed without server.deps.inline

### Patch Changes

- 43f78a3: fix(vbi,vquery,vseed): fix OR range filters, inclusive date-only bounds, literal substring matching, and VSeed exports/schemas

## 0.7.5

### Patch Changes

- 57fba62: Preserve empty strings for `string` columns during row casting instead of coercing them to `null`, while continuing to cast empty values in non-string columns to `null`.

## 0.7.4

### Patch Changes

- 7441b61: Add an independent VBI QueryBuilder with persistent, collaborative query state, calculated fields, queryProfile() and queryBins(). Reuse query capabilities in ChartBuilder while preserving existing chart APIs.

  Extend VQuery with FROM subqueries, conditional projections and validated numeric expressions for period comparisons, percentages and other BI calculations. Improve in-memory execution performance and organize SQL parsing, compilation and adapters without changing public package entrypoints.

## 0.7.3

### Patch Changes

- 80b3739: Add reusable table layout, field width, empty-cell text, and label presentation options to VSeed while preserving existing defaults. Add connected dataset source replacement to VQuery and root filter operator accessors to VBI to reduce integration code.

## 0.7.2

## 0.7.1

## 0.7.0

### Patch Changes

- 21e6338: Expose parameterized `compileQuery` with MySQL as the default dialect and explicit `convertDSLToMysql` / `convertDSLToDuckDB` helpers, replacing `convertDSLToSQL`. Keep dataset queries on the DuckDB strategy.

  Align MySQL and DuckDB aggregation, date grouping, string matching, NULL ordering, and median/quantile behavior. Add a shared real-schema DSL catalog that snapshots both dialects without database test dependencies.

  Default browser and Node dataset storage to memory. Keep separate Node and browser strategy entrypoints with shared constructor option types, and enable IndexedDB persistence only with `new VQuery({ enableIndexedDB: true })`.

## 0.6.5

## 0.6.4

## 0.6.3

## 0.6.2

## 0.6.1

## 0.6.0

## 0.5.7

## 0.5.6

## 0.5.5

## 0.5.4

## 0.5.3

## 0.5.2

## 0.5.1

## 0.5.0

## 0.4.28

## 0.4.27

## 0.4.26

## 0.4.25

## 0.4.24

## 0.4.23

## 0.4.22

## 0.4.21

## 0.4.20

## 0.4.19

## 0.4.18

## 0.4.17

## 0.4.16

## 0.4.15

### Patch Changes

- fix: ci not working

## 0.4.14

## 0.4.13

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

## 0.4.8

## 0.4.7

## 0.4.6

## 0.4.5

## 0.4.4

## 0.4.3

## 0.4.2

## 0.4.1

## 0.4.0

## 0.3.16

## 0.3.15

## 0.3.14

### Patch Changes

- 65cbc08: feat: optimize the vquery core code

## 0.3.13

## 0.3.12

## 0.3.11

## 0.3.10

## 0.3.9

## 0.3.8

## 0.3.7

## 0.3.6

## 0.3.5

## 0.3.4

## 0.3.3

## 0.3.2

## 0.3.1

### Patch Changes

- chore: upgrade the latest node,pnpm,npm version

## 0.3.0

## 0.2.9

## 0.2.8

## 0.2.7

## 0.2.6

### Patch Changes

- feat: optimize the exports in vquery package.json

## 0.2.5

### Patch Changes

- fix: main field error in package.json

## 0.2.4

### Patch Changes

- feat: build vquery for both node and browser env

## 0.2.3

## 0.2.2

## 0.2.1

## 0.2.0

## 0.1.51

## 0.1.50

### Patch Changes

- b0b8cda: feat: optimize the createDataset interface

## 0.1.49

### Patch Changes

- feat: add query dsl and dataset

## 0.1.48

### Patch Changes

- feat: add query dsl for dataset query

## 0.1.47

### Patch Changes

- b96b2dc: feat: add connectTemporaryDataset

## 0.1.46

### Patch Changes

- ee79ee9: break: add dataset instead of file

## 0.1.45

## 0.1.44

### Patch Changes

- 0365643: Fix some bugs

## 0.1.43

## 0.1.42

## 0.1.41

## 0.1.40

## 0.1.39

## 0.1.38

## 0.1.37

## 0.1.36

## 0.1.35

## 0.1.34

### Patch Changes

- c646163: feat: use duckdb wasm URL instead of js deliver

## 0.1.33

## 0.1.32

## 0.1.31

## 0.1.30

## 0.1.29

### Patch Changes

- break: rename read and write

## 0.1.28

### Patch Changes

- feat: add package vquery
