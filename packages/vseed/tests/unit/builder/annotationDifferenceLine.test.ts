import { beforeAll, describe, expect, test } from '@rstest/core'
import { Builder } from 'src/builder'
import { registerAll } from 'src/builder/register/all'
import { autoFormatter } from 'src/pipeline/utils'
import type { Datum, VSeed } from 'src/types'

type DifferenceCoordinateCallback = (
  data: Datum[],
  relativeSeries: {
    getStackValueField: () => string
  },
) => Datum[]

const baseDataset = [
  { year: '1930', autocracies: 129, democracies: 23 },
  { year: '2000', autocracies: 89, democracies: 87 },
]

const negativeValueDataset = [
  { year: '1930', autocracies: -120 },
  { year: '1940', autocracies: -90 },
  { year: '2000', autocracies: -60 },
]

const negativeStackDataset = [
  { year: '1930', autocracies: -129, democracies: -23 },
  { year: '2000', autocracies: -89, democracies: -7 },
]

const annotationDifferenceLine = {
  start: {
    selector: { year: '1930', autocracies: 129 },
  },
  end: {
    selector: { year: '2000', autocracies: 89 },
  },
  differenceType: 'percent' as const,
  textFontSize: 14,
  textColor: '#ffffff',
  textBackgroundColor: '#212121',
  lineColor: '#212121',
}

const annotationDifferenceLineWithDefaults = {
  start: {
    selector: { year: '1930', autocracies: 129 },
  },
  end: {
    selector: { year: '2000', autocracies: 89 },
  },
  differenceType: 'percent' as const,
}

const cases: Array<{ name: string; vseed: VSeed; expectedAnnotation: typeof annotationDifferenceLineWithDefaults }> = [
  {
    name: 'column preserves annotationDifferenceLine',
    vseed: {
      chartType: 'column',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [{ id: 'autocracies', encoding: 'yAxis' }],
      annotationDifferenceLine,
    },
    expectedAnnotation: annotationDifferenceLine,
  },
  {
    name: 'line preserves annotationDifferenceLine',
    vseed: {
      chartType: 'line',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [{ id: 'autocracies', encoding: 'yAxis' }],
      annotationDifferenceLine: annotationDifferenceLineWithDefaults,
    },
    expectedAnnotation: annotationDifferenceLineWithDefaults,
  },
  {
    name: 'area preserves annotationDifferenceLine',
    vseed: {
      chartType: 'area',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [{ id: 'autocracies', encoding: 'yAxis' }],
      annotationDifferenceLine: annotationDifferenceLineWithDefaults,
    },
    expectedAnnotation: annotationDifferenceLineWithDefaults,
  },
  {
    name: 'bar preserves annotationDifferenceLine',
    vseed: {
      chartType: 'bar',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'yAxis' }],
      measures: [{ id: 'autocracies', encoding: 'xAxis' }],
      annotationDifferenceLine,
    },
    expectedAnnotation: annotationDifferenceLine,
  },
  {
    name: 'columnParallel preserves annotationDifferenceLine',
    vseed: {
      chartType: 'columnParallel',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [
        { id: 'autocracies', encoding: 'yAxis' },
        { id: 'democracies', encoding: 'yAxis' },
      ],
      annotationDifferenceLine,
    },
    expectedAnnotation: annotationDifferenceLine,
  },
  {
    name: 'barParallel preserves annotationDifferenceLine',
    vseed: {
      chartType: 'barParallel',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'yAxis' }],
      measures: [
        { id: 'autocracies', encoding: 'xAxis' },
        { id: 'democracies', encoding: 'xAxis' },
      ],
      annotationDifferenceLine,
    },
    expectedAnnotation: annotationDifferenceLine,
  },
]

const buildSpec = (vseed: VSeed) => {
  const builder = Builder.from(vseed)
  const advanced = builder.buildAdvanced()

  if (!advanced) {
    throw new Error('Expected advanced vseed to be built before spec assertions')
  }

  return {
    advanced,
    spec: builder.buildSpec(advanced),
  }
}

describe('annotationDifferenceLine', () => {
  beforeAll(() => {
    registerAll()
  })

  cases.forEach(({ name, vseed, expectedAnnotation }) => {
    test(name, () => {
      const builder = Builder.from(vseed)
      const advanced = builder.buildAdvanced()

      expect(advanced).toBeDefined()
      expect(advanced?.annotation.annotationDifferenceLine).toEqual(expectedAnnotation)
      expect(builder.buildSpec(advanced!)).toBeDefined()
    })
  })

  test('column compiles positive annotationDifferenceLine into a top-gutter step markLine', () => {
    const { spec } = buildSpec({
      chartType: 'column',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [{ id: 'autocracies', encoding: 'yAxis' }],
      annotationDifferenceLine: annotationDifferenceLineWithDefaults,
    })

    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine?.[0]).toMatchObject({
      type: 'type-step',
      connectDirection: 'top',
      expandDistance: expect.any(Function),
      line: {
        style: {
          lineDash: [0],
          lineWidth: 1,
          cornerRadius: 3,
          stroke: '#BCC1CB',
        },
      },
      label: expect.objectContaining({
        text: '-31.01%',
        position: 'middle',
        style: expect.objectContaining({
          fill: '#ffffff',
          fontSize: 12,
        }),
        labelBackground: {
          visible: true,
          padding: 4,
          style: expect.objectContaining({
            fill: '#BCC1CB',
            stroke: '#BCC1CB',
            lineWidth: 1,
            cornerRadius: 3,
          }),
        },
      }),
      endSymbol: expect.objectContaining({
        visible: true,
        size: 6,
        refX: -4,
      }),
    })
    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine?.[0]?.coordinates).toEqual(expect.any(Function))
    expect((spec as { markLine?: Array<Record<string, any>> }).markLine?.[0]?.endSymbol).not.toHaveProperty('symbolType')
    expect((spec as { region?: Array<Record<string, any>> }).region?.[0]?.padding).toMatchObject({ top: 36 })
  })

  test('bar compiles positive annotationDifferenceLine into a right-gutter step markLine', () => {
    const { spec } = buildSpec({
      chartType: 'bar',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'yAxis' }],
      measures: [{ id: 'autocracies', encoding: 'xAxis' }],
      annotationDifferenceLine: annotationDifferenceLineWithDefaults,
    })

    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine?.[0]).toMatchObject({
      type: 'type-step',
      connectDirection: 'right',
      expandDistance: expect.any(Function),
      line: {
        style: {
          lineDash: [0],
          lineWidth: 1,
          cornerRadius: 3,
        },
      },
    })
    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine?.[0]?.coordinates).toEqual(expect.any(Function))
    expect((spec as { region?: Array<Record<string, any>> }).region?.[0]?.padding).toMatchObject({ right: 44 })
  })

  test('column applies annotationDifferenceLine lineStyle from DSL', () => {
    const { spec } = buildSpec({
      chartType: 'column',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [{ id: 'autocracies', encoding: 'yAxis' }],
      annotationDifferenceLine: {
        ...annotationDifferenceLineWithDefaults,
        lineStyle: 'dotted',
      },
    })

    expect((spec as { markLine?: Array<Record<string, any>> }).markLine?.[0]?.line).toMatchObject({
      style: expect.objectContaining({
        lineDash: [2, 5],
      }),
    })
  })

  test('column maps dashed annotationDifferenceLine lineStyle to a compact dash pattern', () => {
    const { spec } = buildSpec({
      chartType: 'column',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [{ id: 'autocracies', encoding: 'yAxis' }],
      annotationDifferenceLine: {
        ...annotationDifferenceLineWithDefaults,
        lineStyle: 'dashed',
      },
    })

    expect((spec as { markLine?: Array<Record<string, any>> }).markLine?.[0]?.line).toMatchObject({
      style: expect.objectContaining({
        lineDash: [2, 2],
      }),
    })
  })

  test('line compiles annotationDifferenceLine into a bracket step markLine', () => {
    const { spec } = buildSpec({
      chartType: 'line',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [{ id: 'autocracies', encoding: 'yAxis' }],
      annotationDifferenceLine: annotationDifferenceLineWithDefaults,
    })

    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine?.[0]).toMatchObject({
      type: 'type-step',
      connectDirection: 'right',
      expandDistance: expect.any(Function),
      line: {
        multiSegment: true,
        mainSegmentIndex: 1,
        style: [
          {
            lineDash: [2, 2],
            lineWidth: 1,
            stroke: '#BCC1CB',
          },
          {
            lineWidth: 1,
            stroke: '#BCC1CB',
          },
          {
            lineDash: [2, 2],
            lineWidth: 1,
            stroke: '#BCC1CB',
          },
        ],
      },
      label: expect.objectContaining({
        position: 'middle',
        refY: 0,
        style: expect.objectContaining({
          fill: '#ffffff',
          fontSize: 12,
        }),
        labelBackground: {
          visible: true,
          padding: 4,
          style: expect.objectContaining({
            fill: '#BCC1CB',
            stroke: '#BCC1CB',
            lineWidth: 1,
            cornerRadius: 3,
          }),
        },
      }),
    })
    expect((spec as { markLine?: Array<Record<string, any>> }).markLine?.[0]?.label).not.toHaveProperty('confine')
    expect((spec as { region?: Array<Record<string, any>> }).region?.[0]?.padding).toMatchObject({ right: 44 })
  })

  test('area compiles annotationDifferenceLine into a bracket step markLine', () => {
    const { spec } = buildSpec({
      chartType: 'area',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [{ id: 'autocracies', encoding: 'yAxis' }],
      annotationDifferenceLine: annotationDifferenceLineWithDefaults,
    })

    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine?.[0]).toMatchObject({
      type: 'type-step',
      connectDirection: 'right',
      expandDistance: expect.any(Function),
      line: {
        multiSegment: true,
        mainSegmentIndex: 1,
        style: [
          {
            lineDash: [2, 2],
            lineWidth: 1,
            stroke: '#BCC1CB',
          },
          {
            lineWidth: 1,
            stroke: '#BCC1CB',
          },
          {
            lineDash: [2, 2],
            lineWidth: 1,
            stroke: '#BCC1CB',
          },
        ],
      },
      label: expect.objectContaining({
        position: 'middle',
        refY: 0,
      }),
    })
    expect((spec as { markLine?: Array<Record<string, any>> }).markLine?.[0]?.label).not.toHaveProperty('confine')
    expect((spec as { region?: Array<Record<string, any>> }).region?.[0]?.padding).toMatchObject({ right: 44 })
  })

  test('columnParallel compiles positive annotationDifferenceLine into a top-gutter step markLine', () => {
    const { spec } = buildSpec({
      chartType: 'columnParallel',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [
        { id: 'autocracies', encoding: 'yAxis' },
        { id: 'democracies', encoding: 'yAxis' },
      ],
      annotationDifferenceLine,
    })

    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine?.[0]).toMatchObject({
      type: 'type-step',
      connectDirection: 'top',
      expandDistance: expect.any(Function),
    })
    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine?.[0]?.coordinates).toEqual(expect.any(Function))
    expect((spec as { region?: Array<Record<string, any>> }).region?.[0]?.padding).toMatchObject({ top: 36 })
  })

  test('barParallel compiles positive annotationDifferenceLine into a right-gutter step markLine', () => {
    const { spec } = buildSpec({
      chartType: 'barParallel',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'yAxis' }],
      measures: [
        { id: 'autocracies', encoding: 'xAxis' },
        { id: 'democracies', encoding: 'xAxis' },
      ],
      annotationDifferenceLine,
    })

    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine?.[0]).toMatchObject({
      type: 'type-step',
      connectDirection: 'right',
      expandDistance: expect.any(Function),
    })
    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine?.[0]?.coordinates).toEqual(expect.any(Function))
    expect((spec as { region?: Array<Record<string, any>> }).region?.[0]?.padding).toMatchObject({ right: 44 })
  })

  test('line fixes bracket main segment to the region right edge via expandDistance callback', () => {
    const { spec } = buildSpec({
      chartType: 'line',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [{ id: 'autocracies', encoding: 'yAxis' }],
      annotationDifferenceLine: annotationDifferenceLineWithDefaults,
    })

    const expandDistance = (spec as { markLine?: Array<Record<string, any>> }).markLine?.[0]
      ?.expandDistance as ((markerData: unknown, context: any) => number) | undefined

    expect(
      expandDistance?.(undefined, {
        region: {
          getLayoutStartPoint: () => ({ x: 12, y: 8 }),
          getLayoutRect: () => ({ width: 200, height: 120 }),
        },
        startRegion: undefined,
        endRegion: undefined,
        coordinatePoints: [
          { x: 48, y: 36 },
          { x: 168, y: 84 },
        ],
      }),
    ).toBe(64)
  })

  test('bar fixes bracket main segment to the region right edge via expandDistance callback', () => {
    const { spec } = buildSpec({
      chartType: 'bar',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'yAxis' }],
      measures: [{ id: 'autocracies', encoding: 'xAxis' }],
      annotationDifferenceLine: annotationDifferenceLineWithDefaults,
    })

    const expandDistance = (spec as { markLine?: Array<Record<string, any>> }).markLine?.[0]
      ?.expandDistance as ((markerData: unknown, context: any) => number) | undefined

    expect(
      expandDistance?.(undefined, {
        region: {
          getLayoutStartPoint: () => ({ x: 10, y: 12 }),
          getLayoutRect: () => ({ width: 220, height: 140 }),
        },
        startRegion: undefined,
        endRegion: undefined,
        coordinatePoints: [
          { x: 52, y: 60 },
          { x: 160, y: 96 },
        ],
      }),
    ).toBe(90)
  })

  test('stacked negative column fixes the main segment to the region bottom edge via expandDistance callback', () => {
    const { spec } = buildSpec({
      chartType: 'column',
      dataset: negativeStackDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [
        { id: 'autocracies', encoding: 'yAxis' },
        { id: 'democracies', encoding: 'yAxis' },
      ],
      annotationDifferenceLine: {
        start: { selector: { year: '1930' } },
        end: { selector: { year: '2000' } },
        differenceType: 'absolute',
      },
    })

    const expandDistance = (spec as { markLine?: Array<Record<string, any>> }).markLine?.[0]
      ?.expandDistance as ((markerData: unknown, context: any) => number) | undefined

    expect(
      expandDistance?.(undefined, {
        region: {
          getLayoutStartPoint: () => ({ x: 12, y: 8 }),
          getLayoutRect: () => ({ width: 200, height: 120 }),
        },
        startRegion: undefined,
        endRegion: undefined,
        coordinatePoints: [
          { x: 48, y: 36 },
          { x: 168, y: 84 },
        ],
      }),
    ).toBe(64)
  })

  test('stacked negative bar fixes the main segment to the region left edge via expandDistance callback', () => {
    const { spec } = buildSpec({
      chartType: 'bar',
      dataset: negativeStackDataset,
      dimensions: [{ id: 'year', encoding: 'yAxis' }],
      measures: [
        { id: 'autocracies', encoding: 'xAxis' },
        { id: 'democracies', encoding: 'xAxis' },
      ],
      annotationDifferenceLine: {
        start: { selector: { year: '1930', autocracies: -129 } },
        end: { selector: { year: '2000', autocracies: -89 } },
        differenceType: 'absolute',
      },
    })

    const expandDistance = (spec as { markLine?: Array<Record<string, any>> }).markLine?.[0]
      ?.expandDistance as ((markerData: unknown, context: any) => number) | undefined

    expect(
      expandDistance?.(undefined, {
        region: {
          getLayoutStartPoint: () => ({ x: 12, y: 8 }),
          getLayoutRect: () => ({ width: 200, height: 120 }),
        },
        startRegion: undefined,
        endRegion: undefined,
        coordinatePoints: [
          { x: 48, y: 36 },
          { x: 168, y: 84 },
        ],
      }),
    ).toBe(56)
  })

  test('bar keeps multiple gutter annotations pinned to the same right edge', () => {
    const { spec } = buildSpec({
      chartType: 'bar',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'yAxis' }],
      measures: [{ id: 'autocracies', encoding: 'xAxis' }],
      annotationDifferenceLine: [
        annotationDifferenceLineWithDefaults,
        {
          start: { selector: { year: '2000', autocracies: 89 } },
          end: { selector: { year: '1930', autocracies: 129 } },
          differenceType: 'absolute',
        },
      ],
    })

    const firstExpandDistance = (spec as { markLine?: Array<Record<string, any>> }).markLine?.[0]
      ?.expandDistance as ((markerData: unknown, context: any) => number) | undefined
    const secondExpandDistance = (spec as { markLine?: Array<Record<string, any>> }).markLine?.[1]
      ?.expandDistance as ((markerData: unknown, context: any) => number) | undefined

    const callbackContext = {
      region: {
        getLayoutStartPoint: () => ({ x: 10, y: 12 }),
        getLayoutRect: () => ({ width: 220, height: 140 }),
      },
      startRegion: undefined,
      endRegion: undefined,
      coordinatePoints: [
        { x: 52, y: 60 },
        { x: 160, y: 96 },
      ],
    }

    expect(firstExpandDistance?.(undefined, callbackContext)).toBe(90)
    expect(secondExpandDistance?.(undefined, callbackContext)).toBe(90)
  })

  test('line keeps multiple gutter annotations pinned to the same right edge', () => {
    const { spec } = buildSpec({
      chartType: 'line',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [{ id: 'autocracies', encoding: 'yAxis' }],
      annotationDifferenceLine: [
        annotationDifferenceLineWithDefaults,
        {
          start: { selector: { year: '2000', autocracies: 89 } },
          end: { selector: { year: '1930', autocracies: 129 } },
          differenceType: 'absolute',
        },
      ],
    })

    const firstExpandDistance = (spec as { markLine?: Array<Record<string, any>> }).markLine?.[0]
      ?.expandDistance as ((markerData: unknown, context: any) => number) | undefined
    const secondExpandDistance = (spec as { markLine?: Array<Record<string, any>> }).markLine?.[1]
      ?.expandDistance as ((markerData: unknown, context: any) => number) | undefined

    const callbackContext = {
      region: {
        getLayoutStartPoint: () => ({ x: 12, y: 8 }),
        getLayoutRect: () => ({ width: 200, height: 120 }),
      },
      startRegion: undefined,
      endRegion: undefined,
      coordinatePoints: [
        { x: 48, y: 36 },
        { x: 168, y: 84 },
      ],
    }

    expect(firstExpandDistance?.(undefined, callbackContext)).toBe(64)
    expect(secondExpandDistance?.(undefined, callbackContext)).toBe(64)
  })

  test('difference line region padding keeps the larger user-provided side value', () => {
    const { spec } = buildSpec({
      chartType: 'line',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [{ id: 'autocracies', encoding: 'yAxis' }],
      annotationDifferenceLine: annotationDifferenceLineWithDefaults,
      regionPadding: {
        top: 12,
        right: 96,
      },
    })

    expect((spec as { region?: Array<Record<string, any>> }).region?.[0]?.padding).toMatchObject({
      top: 12,
      right: 96,
    })
  })

  test('stacked column places positive stack-total annotations above the chart', () => {
    const { spec } = buildSpec({
      chartType: 'column',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [
        { id: 'autocracies', encoding: 'yAxis' },
        { id: 'democracies', encoding: 'yAxis' },
      ],
      annotationDifferenceLine: {
        start: { selector: { year: '1930' } },
        end: { selector: { year: '2000' } },
        differenceType: 'absolute',
      },
    })

    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine?.[0]).toMatchObject({
      type: 'type-step',
      connectDirection: 'top',
      label: expect.objectContaining({
        text: '24',
      }),
    })
    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine?.[0]?.coordinates).toEqual(expect.any(Function))
    expect((spec as { region?: Array<Record<string, any>> }).region?.[0]?.padding).toMatchObject({ top: 36 })
  })

  test('stacked column places negative stack-total annotations below the chart', () => {
    const { spec } = buildSpec({
      chartType: 'column',
      dataset: negativeStackDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [
        { id: 'autocracies', encoding: 'yAxis' },
        { id: 'democracies', encoding: 'yAxis' },
      ],
      annotationDifferenceLine: {
        start: { selector: { year: '1930' } },
        end: { selector: { year: '2000' } },
        differenceType: 'absolute',
      },
    })

    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine?.[0]).toMatchObject({
      type: 'type-step',
      connectDirection: 'bottom',
      label: expect.objectContaining({
        text: '56',
      }),
    })
    expect((spec as { region?: Array<Record<string, any>> }).region?.[0]?.padding).toMatchObject({ bottom: 36 })
  })

  test('absolute difference uses the selected measure numFormat when both anchors resolve to the same measure', () => {
    const { spec } = buildSpec({
      chartType: 'column',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [
        {
          id: 'autocracies',
          encoding: 'yAxis',
          autoFormat: false,
          numFormat: {
            prefix: '$',
            fractionDigits: 1,
          },
        },
      ],
      annotationDifferenceLine: {
        start: { selector: { year: '1930' } },
        end: { selector: { year: '2000' } },
        differenceType: 'absolute',
      },
    })

    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine?.[0]).toMatchObject({
      label: expect.objectContaining({
        text: '$-40.0',
      }),
    })
  })

  test('absolute difference falls back to the value axis formatter when measure formatting does not apply', () => {
    const { spec } = buildSpec({
      chartType: 'column',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [{ id: 'autocracies', encoding: 'yAxis' }],
      annotationDifferenceLine: {
        start: { selector: { year: '1930' } },
        end: { selector: { year: '2000' } },
        differenceType: 'absolute',
      },
      yAxis: {
        autoFormat: false,
        numFormat: {
          suffix: ' units',
          fractionDigits: 1,
        },
      },
    })

    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine?.[0]).toMatchObject({
      label: expect.objectContaining({
        text: '-40.0 units',
      }),
    })
  })

  test('absolute difference falls back to autoFormatter when no explicit formatter is configured', () => {
    const { spec } = buildSpec({
      chartType: 'column',
      dataset: [
        { year: '1930', autocracies: 1500000 },
        { year: '2000', autocracies: 500000 },
      ],
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [{ id: 'autocracies', encoding: 'yAxis' }],
      annotationDifferenceLine: {
        start: { selector: { year: '1930' } },
        end: { selector: { year: '2000' } },
        differenceType: 'absolute',
      },
    })

    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine?.[0]).toMatchObject({
      label: expect.objectContaining({
        text: autoFormatter(-1000000),
      }),
    })
  })

  test('stacked column keeps positive element-level brackets above the chart', () => {
    const { advanced, spec } = buildSpec({
      chartType: 'column',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [
        { id: 'autocracies', encoding: 'yAxis' },
        { id: 'democracies', encoding: 'yAxis' },
      ],
      annotationDifferenceLine: {
        start: { selector: { year: '1930', autocracies: 129 } },
        end: { selector: { year: '2000', autocracies: 89 } },
        differenceType: 'absolute',
      },
    })

    const markLine = (spec as { markLine?: Array<Record<string, any>> }).markLine?.[0]

    expect(markLine).toMatchObject({
      type: 'type-step',
      connectDirection: 'top',
      expandDistance: expect.any(Function),
      line: expect.objectContaining({
        multiSegment: true,
        mainSegmentIndex: 1,
      }),
      label: expect.objectContaining({
        position: 'middle',
        refY: 0,
        formatMethod: expect.any(Function),
      }),
    })
    expect(markLine?.label).not.toHaveProperty('confine')
    expect((spec as { region?: Array<Record<string, any>> }).region?.[0]?.padding).toMatchObject({ top: 36 })

    const coordinates = markLine?.coordinates as DifferenceCoordinateCallback | undefined
    const runtimeSeriesData = advanced.dataset.flat().map((datum) => {
      if (datum.year === '1930' && datum.autocracies === 129) {
        return { ...datum, __VCHART_STACK_END: 152 }
      }

      if (datum.year === '1930' && datum.democracies === 23) {
        return { ...datum, __VCHART_STACK_END: 23 }
      }

      if (datum.year === '2000' && datum.autocracies === 89) {
        return { ...datum, __VCHART_STACK_END: 176 }
      }

      if (datum.year === '2000' && datum.democracies === 87) {
        return { ...datum, __VCHART_STACK_END: 87 }
      }

      return datum
    })

    const coordinateData = coordinates?.(runtimeSeriesData, {
      getStackValueField: () => '__STACK_VALUE__',
    })

    expect(coordinateData).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          year: '1930',
          __STACK_VALUE__: 152,
        }),
        expect.objectContaining({
          year: '2000',
          __STACK_VALUE__: 176,
        }),
      ]),
    )

    expect(markLine?.label?.formatMethod?.(coordinateData ?? [], runtimeSeriesData)).toBe('24')
  })

  test('stacked column keeps negative element-level brackets below the chart', () => {
    const { advanced, spec } = buildSpec({
      chartType: 'column',
      dataset: negativeStackDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [
        { id: 'autocracies', encoding: 'yAxis' },
        { id: 'democracies', encoding: 'yAxis' },
      ],
      annotationDifferenceLine: {
        start: { selector: { year: '1930', autocracies: -129 } },
        end: { selector: { year: '2000', autocracies: -89 } },
        differenceType: 'absolute',
      },
    })

    const markLine = (spec as { markLine?: Array<Record<string, any>> }).markLine?.[0]

    expect(markLine).toMatchObject({
      type: 'type-step',
      connectDirection: 'bottom',
      expandDistance: expect.any(Function),
    })
    expect((spec as { region?: Array<Record<string, any>> }).region?.[0]?.padding).toMatchObject({ bottom: 36 })

    const coordinates = markLine?.coordinates as DifferenceCoordinateCallback | undefined
    const runtimeSeriesData = advanced.dataset.flat().map((datum) => {
      if (datum.year === '1930' && datum.autocracies === -129) {
        return { ...datum, __VCHART_STACK_END: -152 }
      }

      if (datum.year === '1930' && datum.democracies === -23) {
        return { ...datum, __VCHART_STACK_END: -23 }
      }

      if (datum.year === '2000' && datum.autocracies === -89) {
        return { ...datum, __VCHART_STACK_END: -96 }
      }

      if (datum.year === '2000' && datum.democracies === -7) {
        return { ...datum, __VCHART_STACK_END: -7 }
      }

      return datum
    })
    const coordinateData = coordinates?.(runtimeSeriesData, {
      getStackValueField: () => '__STACK_VALUE__',
    })

    expect(markLine?.label?.formatMethod?.(coordinateData ?? [], runtimeSeriesData)).toBe('56')
  })

  test('stacked column skips mixed total and element-level selectors', () => {
    const { spec } = buildSpec({
      chartType: 'column',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [
        { id: 'autocracies', encoding: 'yAxis' },
        { id: 'democracies', encoding: 'yAxis' },
      ],
      annotationDifferenceLine: {
        start: { selector: { year: '1930' } },
        end: { selector: { year: '2000', autocracies: 89 } },
        differenceType: 'absolute',
      },
    })

    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine).toEqual([])
  })

  test('stacked bar keeps positive element-level brackets on the chart right side', () => {
    const { advanced, spec } = buildSpec({
      chartType: 'bar',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'yAxis' }],
      measures: [
        { id: 'autocracies', encoding: 'xAxis' },
        { id: 'democracies', encoding: 'xAxis' },
      ],
      annotationDifferenceLine: {
        start: { selector: { year: '1930', autocracies: 129 } },
        end: { selector: { year: '2000', autocracies: 89 } },
        differenceType: 'absolute',
      },
    })

    const markLine = (spec as { markLine?: Array<Record<string, any>> }).markLine?.[0]

    expect(markLine).toMatchObject({
      type: 'type-step',
      connectDirection: 'right',
      expandDistance: expect.any(Function),
      line: expect.objectContaining({
        multiSegment: true,
        mainSegmentIndex: 1,
      }),
      label: expect.objectContaining({
        position: 'middle',
        refY: 0,
        formatMethod: expect.any(Function),
      }),
    })
    expect(markLine?.label).not.toHaveProperty('confine')
    expect((spec as { region?: Array<Record<string, any>> }).region?.[0]?.padding).toMatchObject({ right: 44 })

    const coordinates = markLine?.coordinates as DifferenceCoordinateCallback | undefined
    const runtimeSeriesData = advanced.dataset.flat().map((datum) => {
      if (datum.year === '1930' && datum.autocracies === 129) {
        return { ...datum, __VCHART_STACK_END: 152 }
      }

      if (datum.year === '1930' && datum.democracies === 23) {
        return { ...datum, __VCHART_STACK_END: 23 }
      }

      if (datum.year === '2000' && datum.autocracies === 89) {
        return { ...datum, __VCHART_STACK_END: 176 }
      }

      if (datum.year === '2000' && datum.democracies === 87) {
        return { ...datum, __VCHART_STACK_END: 87 }
      }

      return datum
    })

    const coordinateData = coordinates?.(runtimeSeriesData, {
      getStackValueField: () => '__STACK_VALUE__',
    })

    expect(coordinateData).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          year: '1930',
          __STACK_VALUE__: 152,
        }),
        expect.objectContaining({
          year: '2000',
          __STACK_VALUE__: 176,
        }),
      ]),
    )

    expect(markLine?.label?.formatMethod?.(coordinateData ?? [], runtimeSeriesData)).toBe('24')
  })

  test('stacked bar keeps reversed positive element-level brackets on the chart right side', () => {
    const { spec } = buildSpec({
      chartType: 'bar',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'yAxis' }],
      measures: [
        { id: 'autocracies', encoding: 'xAxis' },
        { id: 'democracies', encoding: 'xAxis' },
      ],
      annotationDifferenceLine: {
        start: { selector: { year: '2000', autocracies: 89 } },
        end: { selector: { year: '1930', autocracies: 129 } },
        differenceType: 'absolute',
      },
    })

    const markLine = (spec as { markLine?: Array<Record<string, any>> }).markLine?.[0]

    expect(markLine).toMatchObject({
      type: 'type-step',
      connectDirection: 'right',
      expandDistance: expect.any(Function),
    })
  })

  test('stacked bar keeps negative element-level brackets on the chart left side', () => {
    const { advanced, spec } = buildSpec({
      chartType: 'bar',
      dataset: negativeStackDataset,
      dimensions: [{ id: 'year', encoding: 'yAxis' }],
      measures: [
        { id: 'autocracies', encoding: 'xAxis' },
        { id: 'democracies', encoding: 'xAxis' },
      ],
      annotationDifferenceLine: {
        start: { selector: { year: '1930', autocracies: -129 } },
        end: { selector: { year: '2000', autocracies: -89 } },
        differenceType: 'absolute',
      },
    })

    const markLine = (spec as { markLine?: Array<Record<string, any>> }).markLine?.[0]

    expect(markLine).toMatchObject({
      type: 'type-step',
      connectDirection: 'left',
      expandDistance: expect.any(Function),
    })
    expect((spec as { region?: Array<Record<string, any>> }).region?.[0]?.padding).toMatchObject({ left: 44 })

    const coordinates = markLine?.coordinates as DifferenceCoordinateCallback | undefined
    const runtimeSeriesData = advanced.dataset.flat().map((datum) => {
      if (datum.year === '1930' && datum.autocracies === -129) {
        return { ...datum, __VCHART_STACK_END: -152 }
      }

      if (datum.year === '1930' && datum.democracies === -23) {
        return { ...datum, __VCHART_STACK_END: -23 }
      }

      if (datum.year === '2000' && datum.autocracies === -89) {
        return { ...datum, __VCHART_STACK_END: -96 }
      }

      if (datum.year === '2000' && datum.democracies === -7) {
        return { ...datum, __VCHART_STACK_END: -7 }
      }

      return datum
    })
    const coordinateData = coordinates?.(runtimeSeriesData, {
      getStackValueField: () => '__STACK_VALUE__',
    })

    expect(markLine?.label?.formatMethod?.(coordinateData ?? [], runtimeSeriesData)).toBe('56')
  })

  test('stacked bar skips mixed total and element-level selectors', () => {
    const { spec } = buildSpec({
      chartType: 'bar',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'yAxis' }],
      measures: [
        { id: 'autocracies', encoding: 'xAxis' },
        { id: 'democracies', encoding: 'xAxis' },
      ],
      annotationDifferenceLine: {
        start: { selector: { year: '1930' } },
        end: { selector: { year: '2000', autocracies: 89 } },
        differenceType: 'absolute',
      },
    })

    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine).toEqual([])
  })

  test('stacked area uses the selected element stack-end value instead of full stack total', () => {
    const { advanced, spec } = buildSpec({
      chartType: 'area',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [
        { id: 'autocracies', encoding: 'yAxis' },
        { id: 'democracies', encoding: 'yAxis' },
      ],
      annotationDifferenceLine: {
        start: { selector: { year: '1930', autocracies: 129 } },
        end: { selector: { year: '2000', autocracies: 89 } },
        differenceType: 'absolute',
      },
    })

    const markLine = (spec as { markLine?: Array<Record<string, any>> }).markLine?.[0]
    expect(markLine).toMatchObject({
      type: 'type-step',
      connectDirection: 'right',
      line: expect.objectContaining({
        multiSegment: true,
        mainSegmentIndex: 1,
      }),
      label: expect.objectContaining({
        position: 'middle',
        refY: 0,
        formatMethod: expect.any(Function),
      }),
    })
    expect(markLine?.label).not.toHaveProperty('confine')

    const coordinates = markLine?.coordinates as DifferenceCoordinateCallback | undefined
    const runtimeSeriesData = advanced.dataset.flat().map((datum) => {
      if (datum.year === '1930' && datum.autocracies === 129) {
        return { ...datum, __VCHART_STACK_END: 152 }
      }

      if (datum.year === '1930' && datum.democracies === 23) {
        return { ...datum, __VCHART_STACK_END: 23 }
      }

      if (datum.year === '2000' && datum.autocracies === 89) {
        return { ...datum, __VCHART_STACK_END: 176 }
      }

      if (datum.year === '2000' && datum.democracies === 87) {
        return { ...datum, __VCHART_STACK_END: 87 }
      }

      return datum
    })

    const coordinateData = coordinates?.(runtimeSeriesData, {
      getStackValueField: () => '__STACK_VALUE__',
    })

    expect(coordinateData).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          year: '1930',
          __STACK_VALUE__: 152,
        }),
        expect.objectContaining({
          year: '2000',
          __STACK_VALUE__: 176,
        }),
      ]),
    )

    expect(markLine?.label?.formatMethod?.(coordinateData ?? [], runtimeSeriesData)).toBe('24')
  })

  test('stacked area runtime formatter uses the selected measure numFormat for absolute differences', () => {
    const { advanced, spec } = buildSpec({
      chartType: 'area',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [
        {
          id: 'autocracies',
          encoding: 'yAxis',
          autoFormat: false,
          numFormat: {
            prefix: '$',
            fractionDigits: 1,
          },
        },
        { id: 'democracies', encoding: 'yAxis' },
      ],
      annotationDifferenceLine: {
        start: { selector: { year: '1930', autocracies: 129 } },
        end: { selector: { year: '2000', autocracies: 89 } },
        differenceType: 'absolute',
      },
    })

    const markLine = (spec as { markLine?: Array<Record<string, any>> }).markLine?.[0]
    const coordinates = markLine?.coordinates as DifferenceCoordinateCallback | undefined
    const runtimeSeriesData = advanced.dataset.flat().map((datum) => {
      if (datum.year === '1930' && datum.autocracies === 129) {
        return { ...datum, __VCHART_STACK_END: 152 }
      }

      if (datum.year === '1930' && datum.democracies === 23) {
        return { ...datum, __VCHART_STACK_END: 23 }
      }

      if (datum.year === '2000' && datum.autocracies === 89) {
        return { ...datum, __VCHART_STACK_END: 176 }
      }

      if (datum.year === '2000' && datum.democracies === 87) {
        return { ...datum, __VCHART_STACK_END: 87 }
      }

      return datum
    })
    const coordinateData = coordinates?.(runtimeSeriesData, {
      getStackValueField: () => '__STACK_VALUE__',
    })

    expect(markLine?.label?.formatMethod?.(coordinateData ?? [], runtimeSeriesData)).toBe('$24.0')
  })

  test('stacked area runtime formatter keeps percent differences at two fraction digits', () => {
    const { advanced, spec } = buildSpec({
      chartType: 'area',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [
        { id: 'autocracies', encoding: 'yAxis' },
        { id: 'democracies', encoding: 'yAxis' },
      ],
      annotationDifferenceLine: {
        start: { selector: { year: '1930', autocracies: 129 } },
        end: { selector: { year: '2000', autocracies: 89 } },
        differenceType: 'percent',
      },
    })

    const markLine = (spec as { markLine?: Array<Record<string, any>> }).markLine?.[0]
    const coordinates = markLine?.coordinates as DifferenceCoordinateCallback | undefined
    const runtimeSeriesData = advanced.dataset.flat().map((datum) => {
      if (datum.year === '1930' && datum.autocracies === 129) {
        return { ...datum, __VCHART_STACK_END: 152 }
      }

      if (datum.year === '1930' && datum.democracies === 23) {
        return { ...datum, __VCHART_STACK_END: 23 }
      }

      if (datum.year === '2000' && datum.autocracies === 89) {
        return { ...datum, __VCHART_STACK_END: 176 }
      }

      if (datum.year === '2000' && datum.democracies === 87) {
        return { ...datum, __VCHART_STACK_END: 87 }
      }

      return datum
    })
    const coordinateData = coordinates?.(runtimeSeriesData, {
      getStackValueField: () => '__STACK_VALUE__',
    })

    expect(markLine?.label?.formatMethod?.(coordinateData ?? [], runtimeSeriesData)).toBe('15.79%')
  })

  test('stacked area label formatter falls back to empty text when runtime percent calculation is invalid', () => {
    const { advanced, spec } = buildSpec({
      chartType: 'area',
      dataset: [
        { year: '1930', autocracies: 0, democracies: 23 },
        { year: '2000', autocracies: 89, democracies: 87 },
      ],
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [
        { id: 'autocracies', encoding: 'yAxis' },
        { id: 'democracies', encoding: 'yAxis' },
      ],
      annotationDifferenceLine: {
        start: { selector: { year: '1930', autocracies: 0 } },
        end: { selector: { year: '2000', autocracies: 89 } },
        differenceType: 'percent',
      },
    })

    const markLine = (spec as { markLine?: Array<Record<string, any>> }).markLine?.[0]
    const coordinates = markLine?.coordinates as DifferenceCoordinateCallback | undefined
    const runtimeSeriesData = advanced.dataset.flat().map((datum) => {
      if (datum.year === '1930' && datum.autocracies === 0) {
        return { ...datum, __VCHART_STACK_END: 0 }
      }

      if (datum.year === '2000' && datum.autocracies === 89) {
        return { ...datum, __VCHART_STACK_END: 176 }
      }

      return datum
    })
    const coordinateData = coordinates?.(runtimeSeriesData, {
      getStackValueField: () => '__STACK_VALUE__',
    })

    expect(markLine?.label?.formatMethod?.(coordinateData ?? [], runtimeSeriesData)).toBe('')
  })

  test('stacked area coordinate and label callbacks ignore non-finite runtime stack-end values', () => {
    const { advanced, spec } = buildSpec({
      chartType: 'area',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [
        { id: 'autocracies', encoding: 'yAxis' },
        { id: 'democracies', encoding: 'yAxis' },
      ],
      annotationDifferenceLine: {
        start: { selector: { year: '1930', autocracies: 129 } },
        end: { selector: { year: '2000', autocracies: 89 } },
        differenceType: 'absolute',
      },
    })

    const markLine = (spec as { markLine?: Array<Record<string, any>> }).markLine?.[0]
    const coordinates = markLine?.coordinates as DifferenceCoordinateCallback | undefined
    const runtimeSeriesData = advanced.dataset.flat().map((datum) => {
      if (datum.year === '1930' && datum.autocracies === 129) {
        return { ...datum, __VCHART_STACK_END: Infinity }
      }

      if (datum.year === '2000' && datum.autocracies === 89) {
        return { ...datum, __VCHART_STACK_END: 176 }
      }

      return datum
    })
    const coordinateData = coordinates?.(runtimeSeriesData, {
      getStackValueField: () => '__STACK_VALUE__',
    })

    expect(coordinateData).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          year: '1930',
          __STACK_VALUE__: 129,
        }),
        expect.objectContaining({
          year: '2000',
          __STACK_VALUE__: 176,
        }),
      ]),
    )
    expect(markLine?.label?.formatMethod?.(coordinateData ?? [], runtimeSeriesData)).toBe('47')
  })

  test('stacked column coordinate callback does not require __VCHART_STACK_END on seriesData', () => {
    const { advanced, spec } = buildSpec({
      chartType: 'column',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [
        { id: 'autocracies', encoding: 'yAxis' },
        { id: 'democracies', encoding: 'yAxis' },
      ],
      annotationDifferenceLine: {
        start: { selector: { year: '1930' } },
        end: { selector: { year: '2000' } },
        differenceType: 'absolute',
      },
    })

    const coordinates = (spec as { markLine?: Array<{ coordinates?: DifferenceCoordinateCallback }> }).markLine?.[0]
      ?.coordinates
    const coordinateData = coordinates?.(advanced.dataset.flat(), {
      getStackValueField: () => '__STACK_VALUE__',
    })

    expect(coordinateData).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          year: '1930',
          __STACK_VALUE__: 152,
        }),
        expect.objectContaining({
          year: '2000',
          __STACK_VALUE__: 176,
        }),
      ]),
    )
  })

  test('stacked column coordinate callback falls back to resolved totals when runtime series data is empty', () => {
    const { spec } = buildSpec({
      chartType: 'column',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [
        { id: 'autocracies', encoding: 'yAxis' },
        { id: 'democracies', encoding: 'yAxis' },
      ],
      annotationDifferenceLine: {
        start: { selector: { year: '1930' } },
        end: { selector: { year: '2000' } },
        differenceType: 'absolute',
      },
    })

    const coordinates = (spec as { markLine?: Array<{ coordinates?: DifferenceCoordinateCallback }> }).markLine?.[0]
      ?.coordinates
    const coordinateData = coordinates?.([], {
      getStackValueField: () => '__STACK_VALUE__',
    })

    expect(coordinateData).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          __STACK_VALUE__: 152,
        }),
        expect.objectContaining({
          __STACK_VALUE__: 176,
        }),
      ]),
    )
  })

  test('column keeps negative values in the bottom gutter', () => {
    const { spec } = buildSpec({
      chartType: 'column',
      dataset: negativeValueDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [{ id: 'autocracies', encoding: 'yAxis' }],
      annotationDifferenceLine: {
        start: { selector: { year: '1930', autocracies: -120 } },
        end: { selector: { year: '2000', autocracies: -60 } },
        differenceType: 'percent',
      },
    })

    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine?.[0]).toMatchObject({
      type: 'type-step',
      connectDirection: 'bottom',
      label: expect.objectContaining({
        text: '-50.00%',
      }),
    })
  })

  test('columnParallel keeps negative values in the bottom gutter', () => {
    const { spec } = buildSpec({
      chartType: 'columnParallel',
      dataset: negativeValueDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [{ id: 'autocracies', encoding: 'yAxis' }],
      annotationDifferenceLine: {
        start: { selector: { year: '1930', autocracies: -120 } },
        end: { selector: { year: '2000', autocracies: -60 } },
        differenceType: 'percent',
      },
    })

    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine?.[0]).toMatchObject({
      type: 'type-step',
      connectDirection: 'bottom',
      label: expect.objectContaining({
        text: '-50.00%',
      }),
    })
  })

  test('bar keeps negative values in the left gutter', () => {
    const { spec } = buildSpec({
      chartType: 'bar',
      dataset: negativeValueDataset,
      dimensions: [{ id: 'year', encoding: 'yAxis' }],
      measures: [{ id: 'autocracies', encoding: 'xAxis' }],
      annotationDifferenceLine: {
        start: { selector: { year: '1930', autocracies: -120 } },
        end: { selector: { year: '2000', autocracies: -60 } },
        differenceType: 'percent',
      },
    })

    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine?.[0]).toMatchObject({
      type: 'type-step',
      connectDirection: 'left',
      label: expect.objectContaining({
        text: '-50.00%',
      }),
    })
  })

  test('barParallel keeps negative values in the left gutter', () => {
    const { spec } = buildSpec({
      chartType: 'barParallel',
      dataset: negativeValueDataset,
      dimensions: [{ id: 'year', encoding: 'yAxis' }],
      measures: [{ id: 'autocracies', encoding: 'xAxis' }],
      annotationDifferenceLine: {
        start: { selector: { year: '1930', autocracies: -120 } },
        end: { selector: { year: '2000', autocracies: -60 } },
        differenceType: 'percent',
      },
    })

    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine?.[0]).toMatchObject({
      type: 'type-step',
      connectDirection: 'left',
      label: expect.objectContaining({
        text: '-50.00%',
      }),
    })
  })

  test('stacked column supports all-negative stack totals', () => {
    const { advanced, spec } = buildSpec({
      chartType: 'column',
      dataset: negativeStackDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [
        { id: 'autocracies', encoding: 'yAxis' },
        { id: 'democracies', encoding: 'yAxis' },
      ],
      annotationDifferenceLine: {
        start: { selector: { year: '1930' } },
        end: { selector: { year: '2000' } },
        differenceType: 'absolute',
      },
    })

    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine?.[0]).toMatchObject({
      type: 'type-step',
      connectDirection: 'bottom',
      label: expect.objectContaining({
        text: '56',
      }),
    })

    const coordinates = (spec as { markLine?: Array<{ coordinates?: DifferenceCoordinateCallback }> }).markLine?.[0]
      ?.coordinates
    const coordinateData = coordinates?.(advanced.dataset.flat(), {
      getStackValueField: () => '__STACK_VALUE__',
    })

    expect(coordinateData).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          year: '1930',
          __STACK_VALUE__: -152,
        }),
        expect.objectContaining({
          year: '2000',
          __STACK_VALUE__: -96,
        }),
      ]),
    )
  })

  test('non-stacked selectors can fall back to selector datum when dataset matches 0 items', () => {
    const { advanced, spec } = buildSpec({
      chartType: 'column',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [{ id: 'autocracies', encoding: 'yAxis' }],
      annotationDifferenceLine: {
        start: { selector: { year: '1930', autocracies: 150 } },
        end: { selector: { year: '2000', autocracies: 89 } },
        differenceType: 'absolute',
      },
    })

    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine?.[0]).toMatchObject({
      type: 'type-step',
      label: expect.objectContaining({
        text: '-61',
      }),
    })

    const coordinates = (spec as { markLine?: Array<{ coordinates?: DifferenceCoordinateCallback }> }).markLine?.[0]
      ?.coordinates
    const coordinateData = coordinates?.(advanced.dataset.flat(), {
      getStackValueField: () => '__STACK_VALUE__',
    })

    expect(coordinateData).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          year: '1930',
          autocracies: 150,
        }),
        expect.objectContaining({
          year: '2000',
          autocracies: 89,
        }),
      ]),
    )
  })

  test('difference line is skipped when selector matches 0 items and cannot provide a numeric value', () => {
    const { spec } = buildSpec({
      chartType: 'column',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [{ id: 'autocracies', encoding: 'yAxis' }],
      annotationDifferenceLine: {
        start: { selector: { year: '1930' } },
        end: { selector: { year: '9999' } },
        differenceType: 'absolute',
      },
    })

    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine).toEqual([])
  })

  test('skips the difference line when a non-stacked anchor selector matches more than one datum', () => {
    const { spec } = buildSpec({
      chartType: 'columnParallel',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [
        { id: 'autocracies', encoding: 'yAxis' },
        { id: 'democracies', encoding: 'yAxis' },
      ],
      annotationDifferenceLine: {
        start: { selector: { year: '1930' } },
        end: { selector: { year: '2000', autocracies: 89 } },
        differenceType: 'percent',
      },
    })

    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine).toEqual([])
  })

  test('skips the difference line when percent difference uses a zero start value', () => {
    const { spec } = buildSpec({
      chartType: 'column',
      dataset: [
        { year: '1930', autocracies: 0 },
        { year: '2000', autocracies: 10 },
      ],
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [{ id: 'autocracies', encoding: 'yAxis' }],
      annotationDifferenceLine: {
        start: { selector: { year: '1930', autocracies: 0 } },
        end: { selector: { year: '2000', autocracies: 10 } },
        differenceType: 'percent',
      },
    })

    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine).toEqual([])
  })

  test('skips malformed difference line configs instead of throwing', () => {
    const { spec } = buildSpec({
      chartType: 'column',
      dataset: baseDataset,
      dimensions: [{ id: 'year', encoding: 'xAxis' }],
      measures: [{ id: 'autocracies', encoding: 'yAxis' }],
      annotationDifferenceLine: [
        {
          end: { selector: { year: '2000', autocracies: 89 } },
        } as any,
        {
          start: { selector: { year: '1930', autocracies: 129 } },
          end: { selector: { year: '2000', autocracies: 89 } },
          differenceType: 'absolute',
        },
        {
          start: {},
          end: { selector: { year: '2000', autocracies: 89 } },
        } as any,
        {
          start: { selector: { year: '1930', autocracies: 129 } },
        } as any,
        {
          start: { selector: { year: '1930', autocracies: 129 } },
          end: {},
        } as any,
      ],
    })

    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine).toHaveLength(1)
    expect((spec as { markLine?: Array<Record<string, unknown>> }).markLine?.[0]).toMatchObject({
      type: 'type-step',
      label: expect.objectContaining({
        text: '-40',
      }),
    })
  })

  test('light theme exposes annotationDifferenceLine defaults', () => {
    const theme = Builder.getTheme('light')

    expect(theme.config?.column?.annotation?.annotationDifferenceLine?.textFontSize).toBeDefined()
    expect(theme.config?.column?.annotation?.annotationDifferenceLine?.lineColor).toBe('#BCC1CB')
    expect(theme.config?.column?.annotation?.annotationDifferenceLine?.lineStyle).toBeUndefined()
    expect(theme.config?.column?.annotation?.annotationDifferenceLine?.textColor).toBe('#ffffff')
    expect(theme.config?.column?.annotation?.annotationDifferenceLine?.textBackgroundColor).toBe('#BCC1CB')
  })

  test('dark theme exposes annotationDifferenceLine defaults', () => {
    const theme = Builder.getTheme('dark')

    expect(theme.config?.column?.annotation?.annotationDifferenceLine?.textFontSize).toBeDefined()
    expect(theme.config?.column?.annotation?.annotationDifferenceLine?.lineColor).toBe('#55595F')
    expect(theme.config?.column?.annotation?.annotationDifferenceLine?.lineStyle).toBeUndefined()
    expect(theme.config?.column?.annotation?.annotationDifferenceLine?.textColor).toBe('#E2E3E6')
    expect(theme.config?.column?.annotation?.annotationDifferenceLine?.textBackgroundColor).toBe('#55595F')
  })
})
