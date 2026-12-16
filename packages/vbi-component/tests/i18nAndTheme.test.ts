import { describe, expect, test } from '@rstest/core'

import { normalizeLocale, SUPPORTED_LOCALES, translate } from '../src/i18n'
import { chartFamilies, chartFamilyNames } from '../src/render/catalog'
import {
  buildShadcnStyleVars,
  resolveShadcnChartTheme,
  SHADCN_PRESET_META,
  SHADCN_THEME_PRESETS,
} from '../src/theme/shadcnThemes'

describe('8-language i18n and shadcn theme engine', () => {
  test('provides complete translations across all 8 locales for all 28 chart types and UI labels', () => {
    expect(SUPPORTED_LOCALES).toHaveLength(8)
    const allCharts = chartFamilyNames.flatMap((family) => [...chartFamilies[family]])

    for (const locale of SUPPORTED_LOCALES) {
      expect(normalizeLocale(locale)).toBe(locale)
      for (const chart of allCharts) {
        const key = `sql_vq_chart_${chart}`
        const value = translate(locale, key)
        expect(value).not.toBe(key)
        expect(value.length).toBeGreaterThan(0)
      }
      for (const family of chartFamilyNames) {
        const key = `sql_vq_family_${family}`
        expect(translate(locale, key)).not.toBe(key)
      }
      for (const preset of SHADCN_THEME_PRESETS) {
        const key = `sql_vq_preset_${preset}`
        expect(translate(locale, key)).not.toBe(key)
      }
      expect(translate(locale, 'sql_vq_query_error')).not.toBe('sql_vq_query_error')
      expect(translate(locale, 'sql_vq_toggle_logic')).not.toBe('sql_vq_toggle_logic')
    }

    expect(translate('en-US', 'sql_vq_value_count', { count: 1 })).toBe('1 value')
    expect(translate('en-US', 'sql_vq_value_count', { count: 3 })).toBe('3 values')
    expect(translate('zh-CN', 'sql_vq_chart_waterfall')).toBe('瀑布图')
    expect(translate('zh-CN', 'sql_vq_chart_gauge')).toBe('仪表盘')
    expect(translate('zh-CN', 'sql_vq_chart_gaugeSegment')).toBe('分段仪表盘')
    expect(translate('ja-JP', 'sql_vq_chart_waterfall')).toBe('ウォーターフォール')
  })

  test('maps shadcn presets, radius, and external host theme tokens cleanly', () => {
    expect(SHADCN_THEME_PRESETS).toHaveLength(8)
    for (const preset of SHADCN_THEME_PRESETS) {
      expect(SHADCN_PRESET_META[preset].swatch).toMatch(/^#/)
      expect(resolveShadcnChartTheme('light', preset, true)).toBe(
        preset === 'mauve' ? 'light' : `shadcn-${preset}-light`,
      )
      expect(resolveShadcnChartTheme('dark', preset, true)).toBe(preset === 'mauve' ? 'dark' : `shadcn-${preset}-dark`)
    }
    expect(resolveShadcnChartTheme('light', 'blue', false)).toBe('light')
    expect(resolveShadcnChartTheme('light', 'blue', true, 'custom-dashboard')).toBe('custom-dashboard')

    const vars = buildShadcnStyleVars(0.5, {
      colorPrimary: '#22c55e',
      colorBgContainer: '#102b22',
      colorText: '#edfdf5',
      colorBorderSecondary: '#315448',
      borderRadius: 12,
      fontFamily: 'Georgia, serif',
    }) as Record<string, string>
    expect(vars['--primary']).toBe('#22c55e')
    expect(vars['--background']).toBe('#102b22')
    expect(vars['--foreground']).toBe('#edfdf5')
    expect(vars['--border']).toBe('#315448')
    expect(vars['--radius']).toBe('12px')
    expect(vars['--vbi-ce-font-family']).toBe('Georgia, serif')
  })
})
