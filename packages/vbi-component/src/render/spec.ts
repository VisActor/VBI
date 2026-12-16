import type { IBarChartSpec, ISpec } from '@visactor/vchart'
import { Builder, type Locale, type Spec, type VSeed } from '@visactor/vseed'

import { normalizeLocale } from '../i18n'
import { prepareChart } from './registrations'
import { rendererKind } from './rendererKind'

export type RenderSpec = Spec
export type RendererKind = ReturnType<typeof rendererKind>

function fitCategoryLabels(spec: IBarChartSpec) {
  const axis = spec.axes?.find((item) => item.type === 'band' && item.orient === 'left')
  const style = axis?.label?.style
  if (!axis?.label || !style || typeof style === 'function') {
    return
  }
  let maxLineWidth = 80
  axis.maxWidth = ({ width }) => {
    maxLineWidth = Math.min(180, Math.floor(width * 0.26))
    return maxLineWidth + 40
  }
  axis.label.style = () => ({ ...style, maxLineWidth })
}

function withDarkBarLabels(seed: VSeed, baseMode: 'light' | 'dark'): VSeed {
  if (
    baseMode !== 'dark' ||
    (seed.chartType !== 'bar' &&
      seed.chartType !== 'barParallel' &&
      seed.chartType !== 'barPercent' &&
      seed.chartType !== 'column' &&
      seed.chartType !== 'columnParallel' &&
      seed.chartType !== 'columnPercent') ||
    seed.label?.labelColor != null ||
    seed.label?.labelStroke != null ||
    seed.label?.labelColorSmartInvert != null
  ) {
    return seed
  }
  return {
    ...seed,
    label: {
      enable: true,
      labelColor: Builder.getTheme('dark')?.config?.[seed.chartType]?.tooltip?.valueColor ?? undefined,
      labelColorSmartInvert: true,
      labelStrokeWidth: 0,
      ...seed.label,
    },
  }
}

export async function buildRenderSpec(
  seed: VSeed,
  themeMode: 'light' | 'dark',
  locale?: string,
  reducedMotion = false,
  signal?: AbortSignal,
  chartTheme?: string,
): Promise<{ kind: RendererKind; spec: RenderSpec }> {
  signal?.throwIfAborted()
  const resolvedTheme = chartTheme && Builder.getTheme(chartTheme) ? chartTheme : themeMode
  prepareChart(seed.chartType, resolvedTheme, themeMode)

  const normalizedLocale: Locale = normalizeLocale(locale)
  const localizedSeed = {
    ...seed,
    theme: resolvedTheme,
    locale: normalizedLocale,
  } satisfies VSeed

  const kind = rendererKind(localizedSeed)
  if (kind === 'chart') {
    const motion = {
      ...('animation' in localizedSeed ? localizedSeed.animation : undefined),
      enable: !reducedMotion,
      morph: !reducedMotion,
    }
    const builder = Builder.from(withDarkBarLabels({ ...localizedSeed, animation: motion } as VSeed, themeMode))
    const spec = builder.build<ISpec>()
    if (
      (seed.chartType === 'bar' || seed.chartType === 'barParallel' || seed.chartType === 'barPercent') &&
      seed.yAxis?.labelAutoLimitLength == null &&
      seed.yAxis?.labelAutoLimit !== false
    ) {
      fitCategoryLabels(spec as IBarChartSpec)
    }
    const barDefaults = spec.type === 'bar' ? { barMaxWidth: 36 } : {}
    const animated = {
      ...barDefaults,
      morph: { enable: !reducedMotion },
      ...spec,
      animation: !reducedMotion,
    }
    return { kind, spec: animated }
  }
  const builder = Builder.from(withDarkBarLabels(localizedSeed, themeMode))
  return { kind, spec: { ...builder.build(), animationAppear: false } }
}
