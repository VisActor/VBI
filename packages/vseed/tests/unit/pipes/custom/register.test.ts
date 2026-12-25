import { updateAdvanced, updateSpec } from 'src/builder/register/custom'
import { Builder } from 'src/builder'

test('custom pipe registration', () => {
  const builderStatic = Builder as unknown as {
    _advancedPipelineMap: Record<string, unknown>
    _specPipelineMap: Record<string, unknown>
    _customAdvancedPipe: Record<string, unknown>
    _customSpecPipe: Record<string, unknown>
  }
  const prevAdvancedPipeline = builderStatic._advancedPipelineMap.bar
  const prevSpecPipeline = builderStatic._specPipelineMap.bar
  const prevCustomAdvancedPipe = builderStatic._customAdvancedPipe.bar
  const prevCustomSpecPipe = builderStatic._customSpecPipe.bar

  try {
    const mockAdvancedPipe = () => ({})
    const mockSpecPipe = () => ({})

    // Mock existing pipelines to avoid undefined errors when getXXXPipeline pushes to them
    const mockAdvancedPipeline = [] as any[]
    const mockSpecPipeline = [] as any[]
    Builder.registerAdvancedPipeline('bar', mockAdvancedPipeline)
    Builder.registerSpecPipeline('bar', mockSpecPipeline)

    updateAdvanced('bar', mockAdvancedPipe)
    // Verify using public static method
    const advancedPipeline = Builder.getAdvancedPipeline('bar')
    expect(advancedPipeline).toContain(mockAdvancedPipe)

    updateSpec('bar', mockSpecPipe)
    // Verify using public static method
    const specPipeline = Builder.getSpecPipeline('bar')
    expect(specPipeline).toContain(mockSpecPipe)
  } finally {
    if (prevAdvancedPipeline === undefined) {
      delete builderStatic._advancedPipelineMap.bar
    } else {
      builderStatic._advancedPipelineMap.bar = prevAdvancedPipeline
    }
    if (prevSpecPipeline === undefined) {
      delete builderStatic._specPipelineMap.bar
    } else {
      builderStatic._specPipelineMap.bar = prevSpecPipeline
    }
    if (prevCustomAdvancedPipe === undefined) {
      delete builderStatic._customAdvancedPipe.bar
    } else {
      builderStatic._customAdvancedPipe.bar = prevCustomAdvancedPipe
    }
    if (prevCustomSpecPipe === undefined) {
      delete builderStatic._customSpecPipe.bar
    } else {
      builderStatic._customSpecPipe.bar = prevCustomSpecPipe
    }
  }
})
