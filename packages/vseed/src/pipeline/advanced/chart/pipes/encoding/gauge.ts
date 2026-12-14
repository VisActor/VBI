import { unique } from 'remeda'
import { MeasureId } from 'src/dataReshape'
import { hasMultipleMeasureInSingleView } from 'src/pipeline/utils'
import type { AdvancedPipe, Dimension, Dimensions, Encoding, Measures } from 'src/types'
import { addColorToEncoding } from './color'

export const defaultEncodingForGauge: AdvancedPipe = (advancedVSeed) => {
  const { measures = [], reshapeMeasures = [], dimensions = [] } = advancedVSeed
  const encoding: Encoding = {}
  generateDefaultDimensionEncoding(dimensions, encoding, hasMultipleMeasureInSingleView(reshapeMeasures))
  generateDefaultMeasureEncoding(measures, encoding)
  return { ...advancedVSeed, encoding }
}

export const encodingForGauge: AdvancedPipe = (advancedVSeed) => {
  const { measures = [], reshapeMeasures = [], dimensions = [] } = advancedVSeed
  const hasDimensionEncoding = dimensions.some((item: Dimension) => item.encoding)
  const encoding: Encoding = {}
  const hasMulti = hasMultipleMeasureInSingleView(reshapeMeasures)

  if (hasDimensionEncoding) {
    generateDimensionEncoding(dimensions, encoding, hasMulti)
  } else {
    generateDefaultDimensionEncoding(dimensions, encoding, hasMulti)
  }

  generateMeasureEncoding(measures, encoding)

  return { ...advancedVSeed, encoding }
}

const generateDefaultDimensionEncoding = (dimensions: Dimensions, encoding: Encoding, isMultiMeasure: boolean) => {
  const uniqueDimIds: string[] = unique(dimensions.map((d) => d.id))
  encoding.color =
    !isMultiMeasure && uniqueDimIds.some((id) => id !== MeasureId)
      ? uniqueDimIds.filter((id) => id !== MeasureId)
      : uniqueDimIds.slice(0)
  encoding.detail = encoding.color
  encoding.tooltip = uniqueDimIds.filter((d) => d !== MeasureId)
  encoding.label = []
  encoding.row = []
  encoding.column = []
}

const generateDimensionEncoding = (dimensions: Dimensions, encoding: Encoding, isMultiMeasure: boolean) => {
  addColorToEncoding(dimensions, encoding, isMultiMeasure)

  encoding.detail = unique(dimensions.filter((item) => item.encoding === 'detail').map((item) => item.id))
  if (encoding.detail.length === 0) {
    encoding.detail = encoding.color && encoding.color.length > 0 ? encoding.color : [MeasureId]
  }

  encoding.tooltip = unique(dimensions.map((item) => item.id)).filter((d) => d !== MeasureId)
  encoding.label = []
  encoding.row = unique(dimensions.filter((item) => item.encoding === 'row').map((item) => item.id))
  encoding.column = unique(dimensions.filter((item) => item.encoding === 'column').map((item) => item.id))
}

const generateDefaultMeasureEncoding = (measures: Measures, encoding: Encoding) => {
  encoding.value = unique(measures.filter((item) => item.encoding === 'value' || !item.encoding).map((item) => item.id))
}

const generateMeasureEncoding = (measures: Measures, encoding: Encoding) => {
  encoding.value = unique(measures.filter((item) => item.encoding === 'value' || !item.encoding).map((item) => item.id))

  const min = unique(measures.filter((item) => item.encoding === 'min').map((item) => item.id))
  if (min.length > 0) {
    encoding.min = [min[0]]
  }

  const max = unique(measures.filter((item) => item.encoding === 'max').map((item) => item.id))
  if (max.length > 0) {
    encoding.max = [max[0]]
  }

  const color = unique(measures.filter((item) => item.encoding === 'color').map((item) => item.id))
  if (color.length > 0) {
    encoding.color = [color[0]]
  }

  const tooltip = unique(measures.filter((item) => item.encoding === 'tooltip').map((item) => item.id))
  encoding.tooltip = unique([...(encoding.tooltip || []), ...tooltip, ...color])
}
