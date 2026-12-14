import { waterfallAdvancedPipeline, waterfallSpecPipeline } from '../../../pipeline'
import { Builder } from '../../builder'

/**
 * @description 注册 Waterfall Chart 的构建管线。
 * 注册后，Builder 将支持构建 Waterfall Chart 的 Spec 和 Advanced Config。
 */
export const registerWaterfall = () => {
  Builder.registerAdvancedPipeline('waterfall', waterfallAdvancedPipeline)
  Builder.registerSpecPipeline('waterfall', waterfallSpecPipeline)
}
