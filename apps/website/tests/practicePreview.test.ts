import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { fileURLToPath } from 'node:url'
import { beforeEach, expect, rs, test } from '@rstest/core'
import React, { isValidElement, type CSSProperties } from 'react'

;(globalThis as typeof globalThis & { React: typeof React }).React = React

const useDarkMock = rs.fn<() => boolean>()
const useLangMock = rs.fn<() => string>()

const RUNTIME_MOCK_URL = 'mock:rspress-core-runtime'

;(globalThis as Record<string, unknown>).__PRACTICE_PREVIEW_TEST_HOOKS__ = {
  useDark: () => useDarkMock(),
  useLang: () => useLangMock(),
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '@rspress/core/runtime' || specifier.includes('@rspress/core/dist/runtime')) {
      return { url: RUNTIME_MOCK_URL, shortCircuit: true }
    }
    return nextResolve(specifier, context)
  },
  load(url, context, nextLoad) {
    if (url === RUNTIME_MOCK_URL) {
      return {
        format: 'module',
        shortCircuit: true,
        source: `
          export const useDark = () => globalThis.__PRACTICE_PREVIEW_TEST_HOOKS__.useDark();
          export const useLang = () => globalThis.__PRACTICE_PREVIEW_TEST_HOOKS__.useLang();
        `,
      }
    }
    return nextLoad(url, context)
  },
})

beforeEach(() => {
  useDarkMock.mockReset()
  useLangMock.mockReset()
})

test('renders PracticePreview with isolated practice-preview wrapper instead of starter-page', async () => {
  useDarkMock.mockReturnValue(false)
  useLangMock.mockReturnValue('zh-CN')

  const { PracticePreview } = await import('../components/practices/PracticePreview')
  const DummyApp = () => null

  const element = PracticePreview({ App: DummyApp })
  expect(isValidElement(element)).toBe(true)

  const props = element.props as {
    className?: string
    style?: CSSProperties
    children?: React.ReactElement<{ locale: string; theme: string }>
  }
  expect(props.className).toBe('practice-preview')
  expect(props.className).not.toContain('starter-page')
  expect(props.style).toEqual({ width: '100%', height: 'clamp(640px, calc(100vh - 180px), 900px)' })
  expect(props.children?.type).toBe(DummyApp)
  expect(props.children?.props).toEqual({ locale: 'zh-CN', theme: 'light' })
})

test('normalizes unsupported locale and forwards dark theme to embedded practice app', async () => {
  useDarkMock.mockReturnValue(true)
  useLangMock.mockReturnValue('fr-FR')

  const { PracticePreview } = await import('../components/practices/PracticePreview')
  const DummyApp = () => null

  const element = PracticePreview({ App: DummyApp })
  const props = element.props as {
    children?: React.ReactElement<{ locale: string; theme: string }>
  }

  expect(props.children?.props).toEqual({ locale: 'zh-CN', theme: 'dark' })
})

test('keeps wide-doc layout styles wired to .practice-preview without inheriting .starter-page grid rules', () => {
  const stylesPath = fileURLToPath(new URL('../components/styles/index.css', import.meta.url))
  const css = readFileSync(stylesPath, 'utf8')

  expect(css).toContain(':has(.starter-page, .practice-preview)')
  expect(css).toContain('.practice-preview {')
  expect(css).not.toContain('.practice-preview {\n  display: grid')
})
