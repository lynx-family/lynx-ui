// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { createElement } from '@lynx-js/react'
import type { ReactNode } from '@lynx-js/react'

import { noop } from '@lynx-js/lynx-ui-common'
import type { MotionValue } from '@lynx-js/motion/mini'
import { renderHook } from '@lynx-js/react/testing-library'
import { expect, it, vi } from 'vitest'

import { SheetContext } from '../context'
import type { SheetContextValue, SheetMethods } from '../context'
import type { SheetTransition } from '../types'
import { useSheetContentController } from './useSheetContentController'

const mocks = vi.hoisted(() => {
  const methods = {
    snapTo: vi.fn(),
    expand: vi.fn(),
    collapse: vi.fn(),
    close: vi.fn(),
    show: vi.fn(),
  }
  return { methods }
})

vi.mock('./useSnap', () => ({ useSnap: () => mocks.methods }))

it('passes the public animation override to every imperative command', () => {
  const registerMethods = vi.fn<(methods: SheetMethods | null) => void>()
  const contextValue: SheetContextValue = {
    show: false,
    forceMount: false,
    mounted: false,
    onUnmount: noop,
    setUncontrolledShow: noop,
    sheetProgress: { current: null as unknown as MotionValue<number> },
    registerMethods,
    side: 'bottom',
    enableRTL: false,
    resolvedSide: 'bottom',
  }

  function Wrapper({ children }: { children: ReactNode }) {
    return createElement(
      SheetContext.Provider,
      { value: contextValue },
      children,
    )
  }

  renderHook(() => useSheetContentController({}), { wrapper: Wrapper })

  const registered = registerMethods.mock.calls[0]?.[0]
  expect(registered).not.toBeNull()
  const transition: SheetTransition = { type: 'tween', duration: 500 }
  const options = { animate: false, snapAnimation: transition }
  const expected = {
    animate: false,
    animationConfig: transition,
    isEntry: undefined,
  }
  registered!.snapTo(1, options)
  registered!.expand(options)
  registered!.collapse(options)
  registered!.close(options)
  registered!.show(options)
  expect(mocks.methods.snapTo).toHaveBeenCalledWith(1, expected)
  for (const method of ['expand', 'collapse', 'close', 'show'] as const) {
    expect(mocks.methods[method]).toHaveBeenCalledWith(expected)
  }
})
