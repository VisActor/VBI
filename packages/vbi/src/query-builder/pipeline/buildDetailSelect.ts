import type { buildPipe } from './types'
import { compileWhereGroup } from './buildWhere'

export const buildDetailSelect: buildPipe = (queryDSL, { vbiDSL }) => ({
  ...queryDSL,
  select: [
    ...vbiDSL.measures.map((node) => ({
      field: node.field,
      alias: node.id,
      ...(node.where && node.where.conditions.length > 0 ? { when: compileWhereGroup(node.where) } : {}),
    })),
    ...vbiDSL.dimensions.map((node) => ({
      field: node.field,
      alias: node.id,
    })),
  ],
})
