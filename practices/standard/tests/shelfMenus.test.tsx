import { expect, test } from '@rstest/core'
import { fireEvent, render, screen } from '@testing-library/react'
import { MeasureFormatPanel } from 'src/components/Shelves/common/MeasureFormatPanel'
import { getMeasureEncodingLabelKey } from 'src/components/Shelves/shelves/MeasureShelf'
import { VBIStoreProvider } from 'src/model'
import {
  getDimensionMenuSelectedKeys,
  getMeasureMenuSelectedKeys,
} from 'src/components/Shelves/utils/menuSelectionUtils'
import { createDefaultBuilder } from 'src/utils/localConnector'

test('getMeasureMenuSelectedKeys marks encoding and aggregate', () => {
  expect(
    getMeasureMenuSelectedKeys({
      encoding: 'primaryYAxis',
      aggregate: { func: 'sum' },
    }),
  ).toEqual(['encoding:primaryYAxis', 'aggregate:sum'])
})

test('getMeasureMenuSelectedKeys keeps quantile submenu state', () => {
  expect(
    getMeasureMenuSelectedKeys({
      aggregate: { func: 'quantile', quantile: 0.75 },
    }),
  ).toEqual(['aggregate:quantile', 'aggregate:quantile:75'])
})

test('getDimensionMenuSelectedKeys falls back to raw value for date fields', () => {
  expect(
    getDimensionMenuSelectedKeys(
      {
        encoding: 'xAxis',
      },
      'date',
    ),
  ).toEqual(['encoding:xAxis', 'aggregate:none'])
})

test('MeasureFormatPanel switches to custom mode in submenu panel', () => {
  const changes: unknown[] = []

  render(
    <VBIStoreProvider builder={createDefaultBuilder()}>
      <MeasureFormatPanel format={{ autoFormat: true }} onFormatChange={(value) => changes.push(value)} />
    </VBIStoreProvider>,
  )

  fireEvent.click(screen.getByText('自定义'))

  expect(changes).toContainEqual({
    type: 'number',
    fractionDigits: 2,
  })
  expect(screen.getByText('清除格式')).toBeInTheDocument()
})

test('gauge measure encoding uses target value label and omits unsupported color/label encodings', () => {
  expect(getMeasureEncodingLabelKey('value', 'gauge')).toBe('shelvesMeasureEncodingGaugeValue')
  expect(getMeasureEncodingLabelKey('value', 'gaugeSegment')).toBe('shelvesMeasureEncodingGaugeValue')
  expect(getMeasureEncodingLabelKey('value', 'histogram')).toBe('shelvesMeasureEncodingValue')

  const builder = createDefaultBuilder()
  builder.chartType.changeChartType('gauge')
  expect(builder.chartType.getSupportedMeasureEncodings()).toEqual([
    'value',
    'min',
    'max',
    'detail',
    'color',
    'tooltip',
  ])
  expect(builder.chartType.getSupportedDimensionEncodings()).toEqual(['color', 'detail', 'tooltip', 'row', 'column'])

  builder.chartType.changeChartType('gaugeSegment')
  expect(builder.chartType.getSupportedMeasureEncodings()).toEqual([
    'value',
    'min',
    'max',
    'detail',
    'color',
    'tooltip',
  ])
  expect(builder.chartType.getSupportedDimensionEncodings()).toEqual(['color', 'detail', 'tooltip', 'row', 'column'])
  builder.doc.destroy()
})
