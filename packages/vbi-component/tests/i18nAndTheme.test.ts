import { describe, expect, test } from '@rstest/core'

import { normalizeLocale, SUPPORTED_LOCALES, translate } from '../src/i18n'
import { chartFamilies, chartFamilyNames } from '../src/render/catalog'
import { buildShadcnStyleVars, resolveChartTheme } from '../src/theme/shadcnThemes'

describe('8-language i18n and light/dark theme engine', () => {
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
      expect(translate(locale, 'sql_vq_add_dimensions')).not.toBe('sql_vq_add_dimensions')
      expect(translate(locale, 'sql_vq_add_measures')).not.toBe('sql_vq_add_measures')
      expect(translate(locale, 'sql_vq_add_filter')).not.toBe('sql_vq_add_filter')
      expect(translate(locale, 'sql_vq_add_group')).not.toBe('sql_vq_add_group')
      expect(translate(locale, 'sql_vq_more_actions')).not.toBe('sql_vq_more_actions')
      expect(translate(locale, 'sql_vq_theme_light')).not.toBe('sql_vq_theme_light')
      expect(translate(locale, 'sql_vq_theme_dark')).not.toBe('sql_vq_theme_dark')
      expect(translate(locale, 'sql_vq_query_error')).not.toBe('sql_vq_query_error')
      expect(translate(locale, 'sql_vq_toggle_logic')).not.toBe('sql_vq_toggle_logic')
      expect(translate(locale, 'sql_vq_collapse_fields')).not.toBe('sql_vq_collapse_fields')
      expect(translate(locale, 'sql_vq_expand_fields')).not.toBe('sql_vq_expand_fields')
      expect(translate(locale, 'sql_vq_resize_fields')).not.toBe('sql_vq_resize_fields')
      expect(translate(locale, 'sql_vq_date_after')).not.toBe('sql_vq_date_after')
      expect(translate(locale, 'sql_vq_date_before')).not.toBe('sql_vq_date_before')
      expect(translate(locale, 'sql_vq_date_on_or_after')).not.toBe('sql_vq_date_on_or_after')
      expect(translate(locale, 'sql_vq_date_on_or_before')).not.toBe('sql_vq_date_on_or_before')
      expect(translate(locale, 'sql_vq_preview')).not.toBe('sql_vq_preview')
    }

    expect(translate('zh-CN', 'sql_vq_add_dimensions')).toBe('添加维度')
    expect(translate('zh-CN', 'sql_vq_add_measures')).toBe('添加指标')
    expect(translate('zh-CN', 'sql_vq_add_filter')).toBe('添加筛选条件')
    expect(translate('zh-CN', 'sql_vq_add_group')).toBe('添加条件组')
    expect(translate('zh-CN', 'sql_vq_more_actions')).toBe('更多操作')

    expect(translate('en-US', 'sql_vq_value_count', { count: 1 })).toBe('1 value')
    expect(translate('en-US', 'sql_vq_value_count', { count: 3 })).toBe('3 values')
    expect(translate('zh-CN', 'sql_vq_chart_waterfall')).toBe('瀑布图')
    expect(translate('zh-CN', 'sql_vq_chart_gauge')).toBe('仪表盘')
    expect(translate('zh-CN', 'sql_vq_chart_gaugeSegment')).toBe('分段仪表盘')
    expect(translate('ja-JP', 'sql_vq_chart_waterfall')).toBe('ウォーターフォール')
  })

  test('resolves light/dark chart themes and maps external host theme tokens cleanly', () => {
    expect(resolveChartTheme('light')).toBe('light')
    expect(resolveChartTheme('dark')).toBe('dark')
    expect(resolveChartTheme('light', 'custom-dashboard')).toBe('custom-dashboard')

    expect(buildShadcnStyleVars()).toBeUndefined()
    expect(buildShadcnStyleVars({})).toBeUndefined()

    const vars = buildShadcnStyleVars({
      colorPrimary: '#22c55e',
      colorBgContainer: '#102b22',
      colorBgElevated: '#15382c',
      colorBgLayout: '#0b1f18',
      colorText: '#edfdf5',
      colorTextSecondary: '#94b8ab',
      colorBorderSecondary: '#315448',
      borderRadius: 12,
      fontFamily: 'Georgia, serif',
    }) as Record<string, string>
    expect(vars['--primary']).toBe('#22c55e')
    expect(vars['--background']).toBe('#102b22')
    expect(vars['--popover']).toBe('#15382c')
    expect(vars['--shell']).toBe('#0b1f18')
    expect(vars['--foreground']).toBe('#edfdf5')
    expect(vars['--accent-foreground']).toBe('#edfdf5')
    expect(vars['--accent']).toBe('color-mix(in oklab, #102b22, #edfdf5 6.5%)')
    expect(vars['--muted']).toBe('color-mix(in oklab, #102b22, #edfdf5 4%)')
    expect(vars['--secondary']).toBe('color-mix(in oklab, #102b22, #edfdf5 5%)')
    expect(vars['--muted-foreground']).toBe('#94b8ab')
    expect(vars['--border']).toBe('#315448')
    expect(vars['--radius']).toBe('12px')
    expect(vars['--vbi-ce-font-family']).toBe('Georgia, serif')

    const fallbackBorderVars = buildShadcnStyleVars({
      colorBorder: '#cbd5e1',
    }) as Record<string, string>
    expect(fallbackBorderVars['--border']).toBe('#cbd5e1')
    expect(fallbackBorderVars['--shell']).toBeUndefined()
  })
})
