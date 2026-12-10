import * as Y from 'yjs'
import { getOrCreateDimensions } from 'src/query-builder/features/dimensions/dimension-utils'
import { getRecommendedDimensionEncodingsForChartType, type SupportedDimensionEncoding } from './dimension-encoding'
import { transitionDimensionEncodings, type EncodingPreferenceMap } from './transition'

export const reapplyDimensionEncodings = (
  dsl: Y.Map<any>,
  chartType: string,
  fromChartType?: string,
  preferences?: EncodingPreferenceMap,
  resetEncodings = false,
) => {
  const dimensions = getOrCreateDimensions(dsl)
  const nodes = dimensions
    .toArray()
    .filter((item): item is Y.Map<any> => item instanceof Y.Map && typeof item.get('field') === 'string')

  const encodings = resetEncodings
    ? getRecommendedDimensionEncodingsForChartType(chartType, nodes.length)
    : transitionDimensionEncodings(
        fromChartType ?? chartType,
        chartType,
        nodes.map((node) => ({
          id: String(node.get('id') ?? ''),
          encoding: node.get('encoding') as SupportedDimensionEncoding | undefined,
        })),
        preferences,
      )

  nodes.forEach((node, index) => {
    if (node.get('encoding') !== encodings[index]) {
      node.set('encoding', encodings[index])
    }
  })
}
