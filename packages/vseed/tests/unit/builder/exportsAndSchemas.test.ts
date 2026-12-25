import { describe, expect, it } from '@rstest/core'
import {
  Builder,
  MeasureEncodingEnum,
  registerCirclePacking,
  registerGauge,
  registerGaugeSegment,
  registerRaceBar,
  registerRaceColumn,
  registerRaceDonut,
  registerRaceLine,
  registerRacePie,
  registerRaceScatter,
  registerSunburst,
  registerTreeMap,
  registerWaterfall,
  zMeasureEncoding,
  zNumFormat,
} from '@visactor/vseed'

describe('VSeed top-level exports and schemas', () => {
  it('exports hierarchy and race chart registration helpers', () => {
    const registers = [
      registerTreeMap,
      registerSunburst,
      registerCirclePacking,
      registerRaceBar,
      registerRaceColumn,
      registerRaceScatter,
      registerRaceLine,
      registerRacePie,
      registerRaceDonut,
      registerWaterfall,
      registerGauge,
      registerGaugeSegment,
    ]
    for (const register of registers) {
      expect(typeof register).toBe('function')
      register()
    }
    expect(Builder.getAdvancedPipeline('treeMap')).toBeDefined()
    expect(Builder.getSpecPipeline('treeMap')).toBeDefined()
    expect(Builder.getAdvancedPipeline('sunburst')).toBeDefined()
    expect(Builder.getSpecPipeline('sunburst')).toBeDefined()
    expect(Builder.getAdvancedPipeline('circlePacking')).toBeDefined()
    expect(Builder.getSpecPipeline('circlePacking')).toBeDefined()
    expect(Builder.getAdvancedPipeline('raceBar')).toBeDefined()
    expect(Builder.getAdvancedPipeline('waterfall')).toBeDefined()
    expect(Builder.getSpecPipeline('waterfall')).toBeDefined()
    expect(Builder.getAdvancedPipeline('gauge')).toBeDefined()
    expect(Builder.getSpecPipeline('gauge')).toBeDefined()
    expect(Builder.getAdvancedPipeline('gaugeSegment')).toBeDefined()
    expect(Builder.getSpecPipeline('gaugeSegment')).toBeDefined()
  })

  it('includes boxplot and histogram encodings in zMeasureEncoding and MeasureEncodingEnum', () => {
    const expected = [
      'primaryYAxis',
      'secondaryYAxis',
      'xAxis',
      'yAxis',
      'angle',
      'radius',
      'size',
      'color',
      'detail',
      'column',
      'label',
      'tooltip',
      'value',
      'q1',
      'median',
      'q3',
      'min',
      'max',
      'outliers',
      'x0',
      'x1',
    ] as const
    for (const encoding of expected) {
      expect(zMeasureEncoding.parse(encoding)).toBe(encoding)
      expect(MeasureEncodingEnum[encoding]).toBe(encoding)
    }
  })

  it('does not inject conflicting default values when parsing partial zNumFormat objects', () => {
    expect(zNumFormat.parse(undefined)).toBeUndefined()
    expect(zNumFormat.parse({})).toEqual({})
    expect(zNumFormat.parse({ type: 'percent' })).toEqual({ type: 'percent' })
    expect(zNumFormat.parse({ type: 'number', fractionDigits: 3, thousandSeparator: true })).toEqual({
      type: 'number',
      fractionDigits: 3,
      thousandSeparator: true,
    })
  })
})
