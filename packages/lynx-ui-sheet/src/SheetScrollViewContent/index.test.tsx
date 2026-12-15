// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { createRef } from '@lynx-js/react'

import { act, fireEvent, render } from '@lynx-js/react/testing-library'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { SheetRoot } from '../SheetRoot'
import { SheetView } from '../SheetView'
import type { SheetRootRef } from '../types'

import { SheetScrollViewContent } from './index'

interface NativeInvocation {
  method: string
  params?: { index?: number, smooth?: boolean }
  success?: (result: unknown) => void
}

afterEach(() => vi.restoreAllMocks())

async function flush(operation: () => void) {
  await act(async () => {
    operation()
    await Promise.resolve()
  })
}

describe('SheetScrollViewContent', () => {
  it('queues a cold ref command until layout and ignores completion of a superseded command', async () => {
    let nativeOffset = 0
    const moves: NativeInvocation[] = []
    const prototype = Object.getPrototypeOf(
      lynx.createSelectorQuery().selectUniqueID(0),
    ) as { invoke: (options: NativeInvocation) => { exec: () => void } }
    vi.spyOn(prototype, 'invoke').mockImplementation(options => ({
      exec: () => {
        if (options.method === 'scrollTo') moves.push(options)
        if (options.method === 'getScrollInfo') {
          options.success?.({ scrollY: nativeOffset })
        }
      },
    }))
    const onOpen = vi.fn()
    const onClose = vi.fn()
    const onSnapChange = vi.fn()
    const ref = createRef<SheetRootRef>()
    const { container } = render(
      <SheetRoot
        ref={ref}
        forceMount
        snapPoints={['25%', '75%']}
        screenHeight={800}
        onOpen={onOpen}
        onClose={onClose}
        onSnapChange={onSnapChange}
      >
        <SheetView>
          <SheetScrollViewContent>
            <text>First row</text>
          </SheetScrollViewContent>
        </SheetView>
      </SheetRoot>,
    )

    await flush(() => {
      ref.current?.snapTo(1, { animate: false })
    })
    expect(moves).toHaveLength(0)

    await flush(() => {
      const panel = container.querySelector(
        '.lynx-ui-sheet__scroll-view-panel',
      )!
      fireEvent.layoutchange(panel, {
        detail: { height: 600, width: 320, left: 0, top: 0 },
      })
    })
    expect(moves.map(move => move.params)).toEqual([{
      index: 2,
      smooth: false,
    }])
    expect(onOpen).not.toHaveBeenCalled()

    await flush(() => {
      nativeOffset = 600
      moves[0].success?.(null)
    })
    expect(onOpen).toHaveBeenCalledTimes(1)
    expect(onSnapChange).toHaveBeenLastCalledWith(1, 600)

    await flush(() => {
      ref.current?.open()
    })
    expect(moves).toHaveLength(1)

    await flush(() => {
      ref.current?.close()
    })
    await flush(() => {
      ref.current?.collapse()
    })
    expect(moves.slice(1).map(move => move.params?.index)).toEqual([0, 1])

    await flush(() => {
      nativeOffset = 0
      moves[1].success?.(null)
    })
    expect(onClose).not.toHaveBeenCalled()
    expect(onSnapChange).toHaveBeenCalledTimes(1)

    await flush(() => {
      nativeOffset = 200
      moves[2].success?.(null)
    })
    expect(onSnapChange.mock.calls).toEqual([[1, 600], [0, 200]])
    expect(onClose).not.toHaveBeenCalled()
    expect(container.querySelector('scroll-view')).not.toBeNull()
  })
})
