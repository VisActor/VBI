import { gaugeAdvancedPipeline, gaugeSpecPipeline } from '../../../pipeline'
import { Builder } from '../../builder'

/**
 * @description 注册 Gauge Chart 的构建管线。
 * 注册后，Builder 将支持构建 Gauge Chart 的 Spec 和 Advanced Config。
 */
export const registerGauge = () => {
  Builder.registerAdvancedPipeline('gauge', gaugeAdvancedPipeline)
  Builder.registerSpecPipeline('gauge', gaugeSpecPipeline)
}
