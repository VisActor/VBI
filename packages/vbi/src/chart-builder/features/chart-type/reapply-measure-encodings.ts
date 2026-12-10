import * as Y from 'yjs'
import { getOrCreateMeasures } from 'src/query-builder/features/measures/measure-utils'
import { getRecommendedMeasureEncodingsForChartType, type SupportedMeasureEncoding } from './measure-encoding'
import { transitionMeasureEncodings, type EncodingPreferenceMap } from './transition'

export const reapplyMeasureEncodings = (
  dsl: Y.Map<any>,
  chartType: string,
  fromChartType?: string,
  preferences?: EncodingPreferenceMap,
  resetEncodings = false,
) => {
  const measures = getOrCreateMeasures(dsl)
  const measureNodes = measures
    .toArray()
    .filter((item): item is Y.Map<any> => item instanceof Y.Map && typeof item.get('field') === 'string')
  const calculations = dsl.get('calculations')
  const calcNodes =
    calculations instanceof Y.Array
      ? calculations
          .toArray()
          .filter((item): item is Y.Map<any> => item instanceof Y.Map && typeof item.get('encoding') === 'string')
      : []
  const nodes = [...measureNodes, ...calcNodes]

  const encodings = resetEncodings
    ? getRecommendedMeasureEncodingsForChartType(chartType, nodes.length)
    : transitionMeasureEncodings(
        fromChartType ?? chartType,
        chartType,
        nodes.map((node) => ({
          id: String(node.get('id') ?? ''),
          encoding: node.get('encoding') as SupportedMeasureEncoding | undefined,
        })),
        preferences,
      )

  nodes.forEach((node, index) => {
    if (node.get('encoding') !== encodings[index]) {
      node.set('encoding', encodings[index])
    }
  })
}
