import { describe, expect, it } from 'vitest'
import {
  Builder,
  MeasureEncodingEnum,
  registerCirclePacking,
  registerRaceBar,
  registerRaceColumn,
  registerRaceDonut,
  registerRaceLine,
  registerRacePie,
  registerRaceScatter,
  registerSunburst,
  registerTreeMap,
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
