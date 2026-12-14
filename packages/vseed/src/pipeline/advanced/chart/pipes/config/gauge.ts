import { pick } from 'remeda'
import { replaceNullToUndefined } from 'src/pipeline/utils'
import type { AdvancedPipe, AdvancedVSeed, Config } from 'src/types'

const GAUGE_CONFIG_KEYS = [
  'backgroundColor',
  'color',
  'legend',
  'min',
  'max',
  'roundCap',
  'cornerRadius',
  'pointer',
  'track',
  'axis',
  'centerText',
  'regionPadding',
  'tooltip',
  'dimensionLinkage',
  'animation',
] as const

const GAUGE_SEGMENT_CONFIG_KEYS = [...GAUGE_CONFIG_KEYS, 'segments', 'padAngle'] as const

const createGaugeConfigPipe =
  (keys: readonly string[]): AdvancedPipe =>
  (advancedVSeed, context) => {
    const { vseed } = context
    const { chartType } = vseed
    const pickedConfig = pick(vseed as unknown as Record<string, unknown>, keys) as Config['gauge']

    return {
      ...advancedVSeed,
      config: {
        ...advancedVSeed.config,
        [chartType]: {
          ...replaceNullToUndefined(pickedConfig),
        },
      },
    } as AdvancedVSeed
  }

export const gaugeConfig: AdvancedPipe = createGaugeConfigPipe(GAUGE_CONFIG_KEYS)
export const gaugeSegmentConfig: AdvancedPipe = createGaugeConfigPipe(GAUGE_SEGMENT_CONFIG_KEYS)
