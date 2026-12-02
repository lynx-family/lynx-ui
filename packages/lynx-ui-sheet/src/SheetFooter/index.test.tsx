// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { runOnBackground, useMemo } from '@lynx-js/react'

import { fireEvent, render } from '@lynx-js/react/testing-library'
import type { MainThread } from '@lynx-js/types'
import { describe, expect, it, vi } from 'vitest'

import { SheetFooterContext } from '../context'

import { SheetFooter } from './index'

interface FooterHarnessProps {
  revision: number
  onHeightChange: (height: number) => void
  onSetFooterRef: (hasElement: boolean) => void
  onUpdateFooterHeight: (height: number) => void
}

function FooterHarness({
  revision,
  onHeightChange,
  onSetFooterRef,
  onUpdateFooterHeight,
}: FooterHarnessProps) {
  const footerContext = useMemo(() => {
    function setFooterMTRef(element: MainThread.Element | null) {
      'main thread'
      runOnBackground(onSetFooterRef)(element !== null)
    }

    function updateFooterHeightMT(height: number) {
      'main thread'
      runOnBackground(onUpdateFooterHeight)(height)
    }

    return {
      resolvedSide: 'bottom' as const,
      setFooterMTRef,
      updateFooterHeightMT,
    }
  }, [onSetFooterRef, onUpdateFooterHeight])

  return (
    <SheetFooterContext.Provider value={footerContext}>
      <SheetFooter onHeightChange={onHeightChange}>
        <text>{String(revision)}</text>
      </SheetFooter>
    </SheetFooterContext.Provider>
  )
}

describe('SheetFooter', () => {
  it('preserves measured height across React main-thread:ref re-renders and resets on unmount', () => {
    const onHeightChange = vi.fn()
    const onSetFooterRef = vi.fn()
    const onUpdateFooterHeight = vi.fn()

    const { container, rerender, unmount } = render(
      <FooterHarness
        revision={1}
        onHeightChange={onHeightChange}
        onSetFooterRef={onSetFooterRef}
        onUpdateFooterHeight={onUpdateFooterHeight}
      />,
    )

    const footerElement = container.firstElementChild!
    expect(onSetFooterRef).toHaveBeenLastCalledWith(true)

    fireEvent.layoutchange(footerElement, {
      detail: { height: 96 },
      params: { height: 96 },
    })
    expect(onUpdateFooterHeight).toHaveBeenLastCalledWith(96)
    expect(onHeightChange).toHaveBeenCalledWith(96)

    // Parent re-render triggered after onHeightChange: ReactLynx detaches old main-thread:ref(null)
    // and attaches the updated main-thread:ref(element) without resetting height to 0.
    onSetFooterRef.mockClear()
    onUpdateFooterHeight.mockClear()
    rerender(
      <FooterHarness
        revision={2}
        onHeightChange={onHeightChange}
        onSetFooterRef={onSetFooterRef}
        onUpdateFooterHeight={onUpdateFooterHeight}
      />,
    )
    expect(onSetFooterRef).toHaveBeenLastCalledWith(true)
    expect(onUpdateFooterHeight).not.toHaveBeenCalledWith(0)
    expect(onUpdateFooterHeight).toHaveBeenLastCalledWith(96)

    // Actual unmount cleanup resets footer ref and height to 0.
    onSetFooterRef.mockClear()
    onUpdateFooterHeight.mockClear()
    unmount()
    expect(onSetFooterRef).toHaveBeenCalledWith(false)
    expect(onUpdateFooterHeight).toHaveBeenCalledWith(0)
    expect(onHeightChange).toHaveBeenLastCalledWith(0)
  })
})
