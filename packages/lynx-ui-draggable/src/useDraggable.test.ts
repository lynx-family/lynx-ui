// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { runOnMainThread, useMainThreadRef } from '@lynx-js/react'

import { renderHook } from '@lynx-js/react/testing-library'
import type { MainThread } from '@lynx-js/types'
import { expect, it, vi } from 'vitest'

import { useDraggable } from './useDraggable'

it('keeps the original coordinates when the input event is reused', async () => {
  const onDragging = vi.fn()
  const { result } = renderHook(() =>
    useDraggable({
      draggableNodeRef: useMainThreadRef<MainThread.Element | null>(null),
      trigger: 'immediate',
      onDragging,
    })
  )
  const handlers = result.current!.eventHandlers
  const start = handlers['main-thread:bindtouchstart']!
  const move = handlers['main-thread:bindtouchmove']
  const mouseDown = handlers['main-thread:bindmousedown']!
  const mouseMove = handlers['main-thread:bindmousemove']
  await runOnMainThread(() => {
    'main thread'
    const point = { pageX: 10, pageY: 20 }
    const touch = { touches: [point] } as unknown as MainThread.TouchEvent
    const mouse = { button: 0, pageX: 30, pageY: 50 } as MainThread.MouseEvent
    start(touch)
    point.pageX = 15
    point.pageY = 16
    mouseMove(mouse)
    move(touch)
    mouseDown(mouse)
    mouse.pageX = 40
    mouse.pageY = 60
    mouseMove(mouse)
  })()
  expect(onDragging.mock.calls).toEqual([
    [{ x: 0, y: 0 }],
    [{ x: 5, y: -4 }],
    [{ x: 15, y: 6 }],
  ])
})
