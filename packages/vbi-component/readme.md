# @visactor/vbi-component

`@visactor/vbi-component` provides composable shadcn/ui-based visual query and chart editor components built on `@visactor/vbi`, `@visactor/vquery`, and `@visactor/vseed`.

## Architecture & Modular Exports

- **`ChartEditor`** (`@visactor/vbi-component/chart-editor`): complete chart editor & viewer workbench (`edit` / `view` modes, `VBIChartBuilder` or local CSV dataset, VQuery execution + LRU caching, VChart/VTable rendering, shadcn theming, 8-language i18n, CSV/PNG export).
- **`VisualQueryEditor`** (`@visactor/vbi-component/visual-query`): standalone visual-query workbench (field sidebar, dimension/measure/filter shelves, detail mode, row limit, drag-and-drop) with a composable `children` preview slot.
- **`FilterTreeEditor` / `FilterTreeDialog` / `FilterGroupChip`** (`@visactor/vbi-component/filter-tree`): standalone nested `AND` / `OR` filter tree editors and pure tree operations.
- **Additional category subpaths**: `@visactor/vbi-component/query`, `@visactor/vbi-component/render`, `@visactor/vbi-component/theme`, `@visactor/vbi-component/i18n`, `@visactor/vbi-component/styles.css`.

## Usage

### `ChartEditor` (Complete Chart Workbench)

```tsx
import { ChartEditor } from '@visactor/vbi-component'

export function Demo() {
  return (
    <div style={{ height: 720 }}>
      <ChartEditor locale='zh-CN' theme='light' />
    </div>
  )
}
```

### With an External `VBIChartBuilder`

```tsx
import type { VBIChartBuilder } from '@visactor/vbi'
import { ChartEditor } from '@visactor/vbi-component'

export function EmbeddedChart({ builder }: { builder: VBIChartBuilder }) {
  return <ChartEditor builder={builder} mode='view' border={false} />
}
```

### `VisualQueryEditor` (Standalone Composable Query Workbench)

```tsx
import { VisualQueryEditor } from '@visactor/vbi-component/visual-query'
```

## Development

```bash
pnpm --filter=@visactor/vbi-component run build
pnpm --filter=@visactor/vbi-component run test:coverage
pnpm --filter=@visactor/vbi-component run typecheck
pnpm --filter=@visactor/vbi-component run lint
```
