import type { IWaterfallChartSpec } from '@visactor/vchart'
import { autoFormatter, createFormatter, createFormatterByMeasure, findMeasureById } from 'src/pipeline/utils'
import type { Datum, Encoding, FoldInfo, Label, Measure, Measures, VChartSpecPipe, WaterfallConfig } from 'src/types'
import { isSemanticWaterfall, resolveWaterfallSemanticPalette } from '../init/waterfall'
import { buildLabel } from './label'

export const labelWaterfall: VChartSpecPipe = (spec, context) => {
  const { advancedVSeed, vseed } = context
  const { chartType, measures = [], dimensions = [], encoding, datasetReshapeInfo, locale } = advancedVSeed
  const config = advancedVSeed.config[chartType] as WaterfallConfig | undefined
  const foldInfo = datasetReshapeInfo[0].foldInfo as FoldInfo
  const firstMeasureId = Object.keys(foldInfo.foldMap)[0]
  const primaryMeasure = firstMeasureId
    ? findMeasureById(measures as Measures, firstMeasureId)
    : (measures[0] as Measure | undefined)

  const baseLabelConfig = config?.label as Label | undefined
  const builtLabel = baseLabelConfig
    ? buildLabel(
        baseLabelConfig,
        vseed.measures,
        vseed.dimensions,
        dimensions,
        measures as Measures,
        encoding as Encoding,
        [foldInfo],
        locale,
      )
    : undefined

  const baseFormatMethod =
    builtLabel && 'formatMethod' in builtLabel && typeof builtLabel.formatMethod === 'function'
      ? builtLabel.formatMethod
      : undefined

  const barLabel = baseFormatMethod
    ? {
        ...builtLabel,
        formatMethod: (text: unknown, datum: Datum) => {
          if (datum && datum[foldInfo.measureId] == null) {
            const raw = datum[foldInfo.measureValue]
            if (raw == null) {
              return ''
            }
            return primaryMeasure ? createFormatterByMeasure(primaryMeasure)(raw as number | string) : String(raw)
          }
          return baseFormatMethod(text, datum)
        },
      }
    : builtLabel

  const stackLabel = config?.stackLabel
  if (!stackLabel) {
    return {
      ...spec,
      ...(barLabel ? { label: barLabel } : {}),
    } as IWaterfallChartSpec
  }

  const formatter = stackLabel.numFormat
    ? createFormatter(stackLabel.numFormat, locale)
    : primaryMeasure?.numFormat || primaryMeasure?.format
      ? createFormatterByMeasure(primaryMeasure)
      : stackLabel.autoFormat
        ? (value: number | string) => autoFormatter(value, locale)
        : createFormatterByMeasure(primaryMeasure)

  const { positiveColor, negativeColor, totalColor } = resolveWaterfallSemanticPalette(config)
  const labelStroke = baseLabelConfig?.labelStroke
  const semantic = isSemanticWaterfall(advancedVSeed, vseed)
  const fallbackTextColor = (baseLabelConfig?.labelColor ?? config?.legend?.labelColor) as string | undefined

  const resolveFill = stackLabel.labelColor
    ? (stackLabel.labelColor as string)
    : semantic && positiveColor && negativeColor && totalColor
      ? (datum?: Datum) => {
          if (datum?.isTotal) {
            return totalColor
          }
          const delta = Number(datum?.end ?? 0) - Number(datum?.start ?? 0)
          return delta < 0 ? negativeColor : positiveColor
        }
      : fallbackTextColor

  return {
    ...spec,
    ...(barLabel ? { label: barLabel } : {}),
    stackLabel: {
      visible: stackLabel.enable !== false,
      position: stackLabel.position ?? 'withChange',
      valueType: stackLabel.valueType ?? 'change',
      offset: stackLabel.offset ?? 4,
      formatMethod: (text: string | number) => {
        if (text == null || text === '') {
          return ''
        }
        const numeric = Number(text)
        return Number.isFinite(numeric) ? formatter(numeric) : String(text)
      },
      overlap: {
        hideOnHit: true,
        clampForce: true,
        priority: (datum?: Datum) => (datum?.isTotal ? 1 : 0),
      },
      style: {
        fill: resolveFill,
        fontSize: (stackLabel.labelFontSize as number | undefined) ?? 12,
        fontWeight: stackLabel.labelFontWeight as string | number | undefined,
        ...(labelStroke ? { stroke: labelStroke, lineWidth: 2 } : {}),
      },
    },
  } as IWaterfallChartSpec
}
