import { pipe, unique, uniqueBy } from 'remeda'
import { MeasureId, MeasureName, ORIGINAL_DATA, Separator } from 'src/dataReshape'
import { createFormatterByDimension, createFormatterByMeasure, findMeasureById } from 'src/pipeline/utils'
import type {
  Datum,
  Dimension,
  Dimensions,
  FoldInfo,
  Measure,
  Measures,
  TooltipConfig,
  UnfoldInfo,
  VChartSpecPipe,
  WaterfallConfig,
} from 'src/types'
import { getWaterfallTotalText } from '../init/waterfall'
import { updateTooltipElement } from './tooltipElement'
import { getTooltipStyle } from './tooltipStyle'

export const tooltipWaterfall: VChartSpecPipe = (spec, context) => {
  const { advancedVSeed, vseed } = context
  const {
    measures = [],
    dimensions = [],
    datasetReshapeInfo,
    chartType,
    encoding,
    reshapeMeasures = [],
    locale,
  } = advancedVSeed
  const config = (advancedVSeed.config?.[chartType] ?? {}) as WaterfallConfig
  const tooltipConfig = (config.tooltip ?? { enable: true }) as TooltipConfig
  const { foldInfo, unfoldInfo } = datasetReshapeInfo[0] as unknown as {
    foldInfo: FoldInfo
    unfoldInfo: UnfoldInfo
  }

  const firstMeasureId = Object.keys(foldInfo.foldMap)[0]
  const allMeasures = measures as Measures
  const vseedMeasures = (vseed.measures ?? measures) as Measures
  const primaryMeasure = firstMeasureId
    ? (findMeasureById(allMeasures, firstMeasureId) ?? findMeasureById(vseedMeasures, firstMeasureId))
    : (allMeasures[0] as Measure | undefined)
  const totalText = getWaterfallTotalText(config)
  const primaryMeasureLabel = primaryMeasure?.alias || primaryMeasure?.id || totalText
  const firstXDimId = encoding.x?.[0]

  const isSyntheticTotal = (datum?: Datum): datum is Datum => Boolean(datum) && datum?.[foldInfo.measureId] == null
  const formatPrimaryValue = (datum: Datum): string => {
    const rawValue = datum[foldInfo.measureValue] as string | number | null | undefined
    if (rawValue == null) {
      return ''
    }
    return primaryMeasure ? createFormatterByMeasure(primaryMeasure)(rawValue) : String(rawValue)
  }

  const tooltipIds = encoding.tooltip || []
  const colorIds = encoding.color || []
  const tooltipDims = pipe(
    (dimensions as Dimensions).filter((item) => tooltipIds.includes(item.id)),
    uniqueBy((item: Dimension) => item.id),
  )
  const tooltipMeasures = pipe(
    vseedMeasures.filter((item) => tooltipIds.includes(item.id)),
    uniqueBy((item: Measure) => item.id),
  )

  const dimMarkContent = tooltipDims.map((dim) => {
    const formatter = createFormatterByDimension(dim, locale)
    return {
      visible: (datum?: Datum) =>
        Boolean(datum) && (datum![dim.id] != null || (isSyntheticTotal(datum) && dim.id === firstXDimId)),
      hasShape: true,
      shapeType: 'rectRound',
      key: () => dim.alias || dim.id,
      value: (datum?: Datum) => {
        if (!datum) return ''
        if (isSyntheticTotal(datum) && datum[dim.id] == null) {
          return String(datum[unfoldInfo.encodingX] ?? totalText)
        }
        return formatter(datum[dim.id] as string | number)
      },
    }
  })

  const defaultMarkContent = {
    visible: true,
    hasShape: true,
    shapeType: 'rectRound',
    key: (datum?: Datum) => {
      if (!datum) return ''
      if (isSyntheticTotal(datum)) {
        return primaryMeasureLabel
      }
      return String(datum[foldInfo.measureName || unfoldInfo.encodingColor] ?? '')
    },
    value: (datum?: Datum) => {
      if (!datum) return ''
      if (isSyntheticTotal(datum)) {
        return formatPrimaryValue(datum)
      }
      const rawValue = datum[foldInfo.measureValue] as string | number
      const measure = findMeasureById(vseedMeasures, datum[foldInfo.measureId] as string)
      return measure ? createFormatterByMeasure(measure)(rawValue) : String(rawValue)
    },
  }

  const extraMeasureMarkContent = tooltipMeasures.map((item) => ({
    visible: (datum?: Datum) => Boolean(datum?.[ORIGINAL_DATA]) && datum?.[foldInfo.measureId] !== item.id,
    hasShape: true,
    shapeType: 'rectRound',
    key: () => item.alias || item.id,
    value: (datum?: Datum) => {
      const originalData = datum?.[ORIGINAL_DATA] as Datum | undefined
      if (!originalData) return ''
      const measure = findMeasureById(vseedMeasures, item.id)
      return createFormatterByMeasure(measure)(originalData[item.id] as string | number)
    },
  }))

  const hasMeasureTooltip = tooltipIds.some((id) => allMeasures.some((item) => item.id === id))
  const hasMeasureIdInColor = colorIds.some((id) =>
    allMeasures.some((item) => item.id === id || id === MeasureId || id === MeasureName),
  )
  const hasMultiMeasureGroup = reshapeMeasures.length > 1

  const dimensionTitleValue = (datum?: Datum) => {
    if (!datum) return ''
    if (isSyntheticTotal(datum)) {
      return String(datum[unfoldInfo.encodingX] ?? totalText)
    }
    const xDimIds = encoding.x || []
    return xDimIds
      .map((id) => {
        const dim = (dimensions as Dimensions).find((item) => item.id === id)
        return dim ? createFormatterByDimension(dim, locale)(datum[id] as string | number) : String(datum[id] ?? '')
      })
      .join(Separator)
  }

  const dimensionContentItem = {
    visible: true,
    shapeType: 'rectRound',
    hasShape: true,
    key: (datum?: Datum) => {
      if (!datum) return ''
      if (isSyntheticTotal(datum)) {
        return primaryMeasureLabel
      }
      if (hasMeasureTooltip) {
        const key = String(datum[foldInfo.measureId] ?? '')
        return foldInfo.foldMap[key] ?? key
      }
      const colorId = String(datum[unfoldInfo.encodingColor] ?? '')
      const colorAlias = unfoldInfo.colorIdMap?.[colorId]?.alias ?? colorId
      if (hasMultiMeasureGroup && !hasMeasureIdInColor) {
        const meaAlias = String(datum[MeasureName] ?? '')
        return unique([colorAlias, meaAlias]).join('-')
      }
      return colorAlias
    },
    value: (datum?: Datum) => {
      if (!datum) return ''
      if (isSyntheticTotal(datum)) {
        return formatPrimaryValue(datum)
      }
      const rawValue = datum[foldInfo.measureValue] as string | number
      const measure = findMeasureById(allMeasures, datum[foldInfo.measureId] as string)
      return createFormatterByMeasure(measure)(rawValue)
    },
  }

  return {
    ...spec,
    tooltip: {
      style: getTooltipStyle(tooltipConfig),
      visible: !!tooltipConfig.enable,
      group: {
        title: {
          visible: false,
        },
      },
      mark: {
        title: {
          visible: false,
        },
        content: [...dimMarkContent, defaultMarkContent, ...extraMeasureMarkContent],
      },
      dimension: {
        title: {
          visible: true,
          value: dimensionTitleValue,
        },
        content: [dimensionContentItem],
      },
      updateElement: updateTooltipElement,
    },
  }
}
