# @visactor/vbi-component

`@visactor/vbi-component` provides the shadcn-based visual query chart editor component (`ChartEditor`) built on `@visactor/vbi`, `@visactor/vquery`, and `@visactor/vseed`.

## Features

- **36 Chart Types**: full VBI/VSeed catalog including column, bar, line, area, pie, donut, waterfall, gauge, gaugeSegment, scatter, radar, funnel, heatmap, boxPlot, histogram, race charts, tables, and pivot tables.
- **Visual Query Workbench**: field search & type filter, drag-and-drop dimension/measure shelves, detail & group filters, detail mode toggle, row limit, undo/redo, CSV import/export, PNG export, and fullscreen mode.
- **shadcn Theming**: light/dark modes, 8 color presets, 5 border-radius scales, live VSeed palette sync, and host `themeToken` mapping.
- **8-Language i18n**: `zh-CN`, `en-US`, `ja-JP`, `ko-KR`, `de-DE`, `fr-FR`, `id-ID`, and `vi-VN`.
- **Dual Mode**: standalone mode with built-in sample/CSV dataset or controlled `VBIChartBuilder` mode (`edit` and `view`).

## Usage

```tsx
import { ChartEditor } from '@visactor/vbi-component'

// Standalone workbench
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

## Development

```bash
pnpm --filter=@visactor/vbi-component run build
pnpm --filter=@visactor/vbi-component run test:coverage
pnpm --filter=@visactor/vbi-component run typecheck
pnpm --filter=@visactor/vbi-component run lint
```
