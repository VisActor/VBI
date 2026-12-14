import { gaugeSegmentAdvancedPipeline, gaugeSegmentSpecPipeline } from '../../../pipeline'
import { Builder } from '../../builder'

/**
 * @description 注册 GaugeSegment Chart（分段仪表盘）的构建管线。
 * 注册后，Builder 将支持构建 GaugeSegment Chart 的 Spec 和 Advanced Config。
 */
export const registerGaugeSegment = () => {
  Builder.registerAdvancedPipeline('gaugeSegment', gaugeSegmentAdvancedPipeline)
  Builder.registerSpecPipeline('gaugeSegment', gaugeSegmentSpecPipeline)
}
