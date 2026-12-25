import 'rstest-canvas-mock'
import { afterEach, beforeAll, rs } from '@rstest/core'
import { WorkerMock } from './tests/__mocks__/worker.mock'

beforeAll(() => {
  // rstest-canvas-mock deletes global.jest in afterAll; restore it before each file when reusing workers.
  ;(globalThis as unknown as { jest: typeof rs }).jest = rs
  if (typeof window !== 'undefined') {
    ;(window as unknown as { jest: typeof rs }).jest = rs
  }
})

// Mock Web Worker
beforeAll(() => {
  // @ts-ignore
  global.Worker = WorkerMock

  // Mock URL.createObjectURL for Worker creation
  global.URL.createObjectURL = rs.fn((_blob: Blob) => {
    return 'blob:mock-url'
  })

  global.URL.revokeObjectURL = rs.fn()
})

beforeAll(() => {
  // 1. 优化 Canvas mock
  rs.spyOn(CanvasRenderingContext2D.prototype, 'createLinearGradient').mockImplementation(
    () =>
      ({
        addColorStop: rs.fn(),
      }) as unknown as CanvasGradient,
  )

  rs.spyOn(CanvasRenderingContext2D.prototype, 'createRadialGradient').mockImplementation(
    () =>
      ({
        addColorStop: rs.fn(),
      }) as unknown as CanvasGradient,
  )

  // 2. 优化 ResizeObserver
  if (!window.ResizeObserver) {
    window.ResizeObserver = rs.fn(() => ({
      observe: rs.fn(),
      unobserve: rs.fn(),
      disconnect: rs.fn(),
    })) as unknown as typeof ResizeObserver
  }
})

afterEach(() => {
  if (typeof document !== 'undefined') {
    document.body.innerHTML = ''
  }
})
