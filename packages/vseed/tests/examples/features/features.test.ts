import type { VSeed } from '@visactor/vseed'
import { Builder, registerAll } from '@visactor/vseed'
import config_0 from './animation/bar-like.json'
import config_1 from './animation/data-update.json'
import config_2 from './animation/line-area.json'
import config_3 from './animation/morph.json'
import config_4 from './animation/pie-like.json'
import config_5 from './animation/radar.json'
import config_6 from './animation/scatter.json'
import config_7 from './annotationArea/area-selector-months.json'
import config_8 from './annotationArea/bar-range-risk.json'
import config_9 from './annotationArea/bar.json'
import config_10 from './annotationArea/boxplot-range-risk.json'
import config_11 from './annotationArea/column-range-risk.json'
import config_12 from './annotationArea/column.json'
import config_13 from './annotationArea/histogram-range-window.json'
import config_14 from './annotationArea/line-range-risk.json'
import config_15 from './annotationArea/line.json'
import config_16 from './annotationArea/scatter-four-quadrants.json'
import config_17 from './annotationArea/scatter-range-empty.json'
import config_18 from './annotationArea/scatter-range-rectangle.json'
import config_19 from './annotationArea/scatter-range-x.json'
import config_20 from './annotationArea/scatter-range-y.json'
import config_21 from './annotationHorizontalLine/fixed-y-value.json'
import config_22 from './annotationHorizontalLine/selector.json'
import config_23 from './annotationPoint/condition.json'
import config_24 from './annotationPoint/partial-datum.json'
import config_25 from './annotationPoint/value-point.json'
import config_26 from './annotationVerticalLine/fixed-x-value.json'
import config_27 from './annotationVerticalLine/selector.json'
import config_28 from './areaStyle/conditional-gradient.json'
import config_29 from './areaStyle/gradient.json'
import config_30 from './barStyle/barstyle-array.json'
import config_31 from './barStyle/conditional-gradient.json'
import config_32 from './barStyle/dimension-condition.json'
import config_33 from './barStyle/gradient.json'
import config_34 from './barStyle/partial-datum.json'
import config_35 from './barStyle/value.json'
import config_36 from './bodyCellStyle/pivotTable-background-scale-with-total.json'
import config_37 from './bodyCellStyle/pivotTable-background-scale.json'
import config_38 from './bodyCellStyle/table-background-scale.json'
import config_39 from './bodyCellStyle/table-background-with-total.json'
import config_40 from './bodyCellStyle/表格条件样式---全局样式.json'
import config_41 from './bodyCellStyle/表格条件样式---多个条件.json'
import config_42 from './bodyCellStyle/表格条件样式---根据度量值设置.json'
import config_43 from './bodyCellStyle/表格条件样式.json'
import config_44 from './bodyCellStyle/透视表条件样式---全局样式.json'
import config_45 from './bodyCellStyle/透视表条件样式---根据度量值设置.json'
import config_46 from './bodyCellStyle/透视表条件样式---符合条件.json'
import config_47 from './brush/enable.json'
import config_48 from './brush/removeonclick.json'
import config_49 from './centerText/defaults.json'
import config_50 from './centerText/empty.json'
import config_51 from './centerText/pivot.json'
import config_52 from './color/colormapping.json'
import config_53 from './color/colorscheme.json'
import config_54 from './columnWidths/01-table.json'
import config_55 from './columnWidths/02-pivotTable.json'
import config_56 from './columnWidths/03-pivotTable-indicatorHeader.json'
import config_57 from './columnWidths/04-pivotChart.json'
import config_58 from './cornerRadius/per-mark.json'
import config_59 from './cornerRadius/stack-group.json'
import config_60 from './dataset/单指标-单维度.json'
import config_61 from './dataset/单指标-多维度.json'
import config_62 from './dataset/单指标-零维度.json'
import config_63 from './dataset/多指标-单维度.json'
import config_64 from './dataset/多指标-多维度.json'
import config_65 from './dataset/多指标-零维度.json'
import config_66 from './dataset/数据维度与指标配置.json'
import config_67 from './dataset/自动选择.json'
import config_68 from './dimensions/列维度.json'
import config_69 from './dimensions/普通维度.json'
import config_70 from './dimensions/行维度.json'
import config_71 from './dimensions/透视维度.json'
import config_72 from './dynamicFilter/annotation-horizontal-line.json'
import config_73 from './dynamicFilter/annotation-point.json'
import config_74 from './dynamicFilter/annotation-vertical-line.json'
import config_75 from './dynamicFilter/area-line-point-style.json'
import config_76 from './dynamicFilter/column-bar-style.json'
import config_77 from './dynamicFilter/pivot-table-cell-style.json'
import config_78 from './dynamicFilter/table-dynamic-cell-style.json'
import config_79 from './formatter/base-dim-formatter-bar.json'
import config_80 from './formatter/base-dim-formatter-dualAxis.json'
import config_81 from './formatter/base-dim-formatter-heatmap.json'
import config_82 from './formatter/base-dim-formatter-pie.json'
import config_83 from './formatter/base-dim-formatter-pivotChart.json'
import config_84 from './formatter/base-dim-formatter-pivotTable.json'
import config_85 from './formatter/base-dim-formatter-radar.json'
import config_86 from './formatter/base-dim-formatter-scatter.json'
import config_87 from './formatter/base-dim-formatter-table.json'
import config_88 from './formatter/base-dim-formatter-treemap.json'
import config_89 from './i18n/en-us.json'
import config_90 from './i18n/zh-cn.json'
import config_91 from './label/enable.json'
import config_92 from './label/presentation.json'
import config_93 from './legend/border.json'
import config_94 from './legend/enable.json'
import config_95 from './legend/labelcolor.json'
import config_96 from './legend/labelfontsize.json'
import config_97 from './legend/labelfontweight.json'
import config_98 from './legend/maxsize.json'
import config_99 from './legend/position.json'
import config_100 from './legend/static.json'
import config_101 from './measures/指标组.json'
import config_102 from './numFormat/autoformat.json'
import config_103 from './numFormat/fractiondigits.json'
import config_104 from './numFormat/ratio-&-symbol.json'
import config_105 from './numFormat/roundingmode.json'
import config_106 from './numFormat/roundingpriority.json'
import config_107 from './numFormat/significantdigits.json'
import config_108 from './numFormat/suffix-&-prefix.json'
import config_109 from './numFormat/thousandseparator.json'
import config_110 from './numFormat/type.json'
import config_111 from './pieStyle/compact-donut.json'
import config_112 from './pieStyle/half-pie.json'
import config_113 from './pointStyle/active-point.json'
import config_114 from './pointStyle/dimension-condition.json'
import config_115 from './pointStyle/measure-condition.json'
import config_116 from './pointStyle/partial-datum.json'
import config_117 from './pointStyle/point-array.json'
import config_118 from './pointStyle/value.json'
import config_119 from './polynomial/column-示例.json'
import config_120 from './polynomial/scatter-示例.json'
import config_121 from './sort/图例自身排序.json'
import config_122 from './sort/指标排序-1.json'
import config_123 from './sort/指标排序.json'
import config_124 from './sort/维度排序-1.json'
import config_125 from './sort/维度排序.json'
import config_126 from './sort/自定义排序(图例id).json'
import config_127 from './sort/自定义排序(图例名称).json'
import config_128 from './sort/自定义排序.json'
import config_129 from './totals/columnTotal.json'
import config_130 from './totals/rowTotal.json'
import config_131 from './totals/singleIndicator.json'

const cases = [
  { name: 'animation/bar-like', vseed: config_0 },
  { name: 'animation/data-update', vseed: config_1 },
  { name: 'animation/line-area', vseed: config_2 },
  { name: 'animation/morph', vseed: config_3 },
  { name: 'animation/pie-like', vseed: config_4 },
  { name: 'animation/radar', vseed: config_5 },
  { name: 'animation/scatter', vseed: config_6 },
  { name: 'annotationArea/area-selector-months', vseed: config_7 },
  { name: 'annotationArea/bar-range-risk', vseed: config_8 },
  { name: 'annotationArea/bar', vseed: config_9 },
  { name: 'annotationArea/boxplot-range-risk', vseed: config_10 },
  { name: 'annotationArea/column-range-risk', vseed: config_11 },
  { name: 'annotationArea/column', vseed: config_12 },
  { name: 'annotationArea/histogram-range-window', vseed: config_13 },
  { name: 'annotationArea/line-range-risk', vseed: config_14 },
  { name: 'annotationArea/line', vseed: config_15 },
  { name: 'annotationArea/scatter-four-quadrants', vseed: config_16 },
  { name: 'annotationArea/scatter-range-empty', vseed: config_17 },
  { name: 'annotationArea/scatter-range-rectangle', vseed: config_18 },
  { name: 'annotationArea/scatter-range-x', vseed: config_19 },
  { name: 'annotationArea/scatter-range-y', vseed: config_20 },
  { name: 'annotationHorizontalLine/fixed-y-value', vseed: config_21 },
  { name: 'annotationHorizontalLine/selector', vseed: config_22 },
  { name: 'annotationPoint/condition', vseed: config_23 },
  { name: 'annotationPoint/partial-datum', vseed: config_24 },
  { name: 'annotationPoint/value-point', vseed: config_25 },
  { name: 'annotationVerticalLine/fixed-x-value', vseed: config_26 },
  { name: 'annotationVerticalLine/selector', vseed: config_27 },
  { name: 'areaStyle/conditional-gradient', vseed: config_28 },
  { name: 'areaStyle/gradient', vseed: config_29 },
  { name: 'barStyle/barstyle-array', vseed: config_30 },
  { name: 'barStyle/conditional-gradient', vseed: config_31 },
  { name: 'barStyle/dimension-condition', vseed: config_32 },
  { name: 'barStyle/gradient', vseed: config_33 },
  { name: 'barStyle/partial-datum', vseed: config_34 },
  { name: 'barStyle/value', vseed: config_35 },
  { name: 'bodyCellStyle/pivotTable-background-scale-with-total', vseed: config_36 },
  { name: 'bodyCellStyle/pivotTable-background-scale', vseed: config_37 },
  { name: 'bodyCellStyle/table-background-scale', vseed: config_38 },
  { name: 'bodyCellStyle/table-background-with-total', vseed: config_39 },
  { name: 'bodyCellStyle/表格条件样式---全局样式', vseed: config_40 },
  { name: 'bodyCellStyle/表格条件样式---多个条件', vseed: config_41 },
  { name: 'bodyCellStyle/表格条件样式---根据度量值设置', vseed: config_42 },
  { name: 'bodyCellStyle/表格条件样式', vseed: config_43 },
  { name: 'bodyCellStyle/透视表条件样式---全局样式', vseed: config_44 },
  { name: 'bodyCellStyle/透视表条件样式---根据度量值设置', vseed: config_45 },
  { name: 'bodyCellStyle/透视表条件样式---符合条件', vseed: config_46 },
  { name: 'brush/enable', vseed: config_47 },
  { name: 'brush/removeonclick', vseed: config_48 },
  { name: 'centerText/defaults', vseed: config_49 },
  { name: 'centerText/empty', vseed: config_50 },
  { name: 'centerText/pivot', vseed: config_51 },
  { name: 'color/colormapping', vseed: config_52 },
  { name: 'color/colorscheme', vseed: config_53 },
  { name: 'columnWidths/01-table', vseed: config_54 },
  { name: 'columnWidths/02-pivotTable', vseed: config_55 },
  { name: 'columnWidths/03-pivotTable-indicatorHeader', vseed: config_56 },
  { name: 'columnWidths/04-pivotChart', vseed: config_57 },
  { name: 'cornerRadius/per-mark', vseed: config_58 },
  { name: 'cornerRadius/stack-group', vseed: config_59 },
  { name: 'dataset/单指标-单维度', vseed: config_60 },
  { name: 'dataset/单指标-多维度', vseed: config_61 },
  { name: 'dataset/单指标-零维度', vseed: config_62 },
  { name: 'dataset/多指标-单维度', vseed: config_63 },
  { name: 'dataset/多指标-多维度', vseed: config_64 },
  { name: 'dataset/多指标-零维度', vseed: config_65 },
  { name: 'dataset/数据维度与指标配置', vseed: config_66 },
  { name: 'dataset/自动选择', vseed: config_67 },
  { name: 'dimensions/列维度', vseed: config_68 },
  { name: 'dimensions/普通维度', vseed: config_69 },
  { name: 'dimensions/行维度', vseed: config_70 },
  { name: 'dimensions/透视维度', vseed: config_71 },
  { name: 'dynamicFilter/annotation-horizontal-line', vseed: config_72 },
  { name: 'dynamicFilter/annotation-point', vseed: config_73 },
  { name: 'dynamicFilter/annotation-vertical-line', vseed: config_74 },
  { name: 'dynamicFilter/area-line-point-style', vseed: config_75 },
  { name: 'dynamicFilter/column-bar-style', vseed: config_76 },
  { name: 'dynamicFilter/pivot-table-cell-style', vseed: config_77 },
  { name: 'dynamicFilter/table-dynamic-cell-style', vseed: config_78 },
  { name: 'formatter/base-dim-formatter-bar', vseed: config_79 },
  { name: 'formatter/base-dim-formatter-dualAxis', vseed: config_80 },
  { name: 'formatter/base-dim-formatter-heatmap', vseed: config_81 },
  { name: 'formatter/base-dim-formatter-pie', vseed: config_82 },
  { name: 'formatter/base-dim-formatter-pivotChart', vseed: config_83 },
  { name: 'formatter/base-dim-formatter-pivotTable', vseed: config_84 },
  { name: 'formatter/base-dim-formatter-radar', vseed: config_85 },
  { name: 'formatter/base-dim-formatter-scatter', vseed: config_86 },
  { name: 'formatter/base-dim-formatter-table', vseed: config_87 },
  { name: 'formatter/base-dim-formatter-treemap', vseed: config_88 },
  { name: 'i18n/en-us', vseed: config_89 },
  { name: 'i18n/zh-cn', vseed: config_90 },
  { name: 'label/enable', vseed: config_91 },
  { name: 'label/presentation', vseed: config_92 },
  { name: 'legend/border', vseed: config_93 },
  { name: 'legend/enable', vseed: config_94 },
  { name: 'legend/labelcolor', vseed: config_95 },
  { name: 'legend/labelfontsize', vseed: config_96 },
  { name: 'legend/labelfontweight', vseed: config_97 },
  { name: 'legend/maxsize', vseed: config_98 },
  { name: 'legend/position', vseed: config_99 },
  { name: 'legend/static', vseed: config_100 },
  { name: 'measures/指标组', vseed: config_101 },
  { name: 'numFormat/autoformat', vseed: config_102 },
  { name: 'numFormat/fractiondigits', vseed: config_103 },
  { name: 'numFormat/ratio-&-symbol', vseed: config_104 },
  { name: 'numFormat/roundingmode', vseed: config_105 },
  { name: 'numFormat/roundingpriority', vseed: config_106 },
  { name: 'numFormat/significantdigits', vseed: config_107 },
  { name: 'numFormat/suffix-&-prefix', vseed: config_108 },
  { name: 'numFormat/thousandseparator', vseed: config_109 },
  { name: 'numFormat/type', vseed: config_110 },
  { name: 'pieStyle/compact-donut', vseed: config_111 },
  { name: 'pieStyle/half-pie', vseed: config_112 },
  { name: 'pointStyle/active-point', vseed: config_113 },
  { name: 'pointStyle/dimension-condition', vseed: config_114 },
  { name: 'pointStyle/measure-condition', vseed: config_115 },
  { name: 'pointStyle/partial-datum', vseed: config_116 },
  { name: 'pointStyle/point-array', vseed: config_117 },
  { name: 'pointStyle/value', vseed: config_118 },
  { name: 'polynomial/column-示例', vseed: config_119 },
  { name: 'polynomial/scatter-示例', vseed: config_120 },
  { name: 'sort/图例自身排序', vseed: config_121 },
  { name: 'sort/指标排序-1', vseed: config_122 },
  { name: 'sort/指标排序', vseed: config_123 },
  { name: 'sort/维度排序-1', vseed: config_124 },
  { name: 'sort/维度排序', vseed: config_125 },
  { name: 'sort/自定义排序(图例id)', vseed: config_126 },
  { name: 'sort/自定义排序(图例名称)', vseed: config_127 },
  { name: 'sort/自定义排序', vseed: config_128 },
  { name: 'totals/columnTotal', vseed: config_129 },
  { name: 'totals/rowTotal', vseed: config_130 },
  { name: 'totals/singleIndicator', vseed: config_131 }
]

describe('features', () => {
  cases.forEach(({ name, vseed }) => {
    test(name, () => {
      registerAll()
      const { vseed: vseedConfig } = vseed as { vseed: unknown }
      const builder = Builder.from(vseedConfig as VSeed)
      const advanced = builder.buildAdvanced()
      
      expect(advanced).toBeDefined()
      expect(advanced).not.toBeNull()
      
      const spec = builder.buildSpec(advanced!)
      
      expect(spec).toBeDefined()
      expect(spec).not.toBeNull()
      
      // Verify builder methods return valid results
      expect(builder.getColorIdMap()).toBeDefined()
      expect(builder.getColorItems()).toBeDefined()
      expect(Builder.getAdvancedPipeline(builder.vseed.chartType)).toBeDefined()
      expect(Builder.getSpecPipeline(builder.vseed.chartType)).toBeDefined()
      expect(Builder.getTheme(builder.vseed.theme)).toBeDefined()
      expect(Builder.getThemeMap()).toBeDefined()
    });
  });
});
