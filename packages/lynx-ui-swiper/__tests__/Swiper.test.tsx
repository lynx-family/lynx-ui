// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { act, fireEvent, render } from '@lynx-js/react/testing-library'
import { expect, it, vi } from 'vitest'

import { Swiper, SwiperItem } from '../src'
import type { SwiperRef } from '../src'

const { lynxTestingEnv } = globalThis as unknown as {
  lynxTestingEnv: {
    mainThread: {
      globalThis: typeof globalThis & {
        __AddInlineStyle: (element: unknown, key: string, value: string) => void
      }
    }
    switchToMainThread: () => void
    switchToBackgroundThread: () => void
  }
}

function swiperElement({
  itemWidth = 100,
  itemHeight = 60,
  spaceBetween = 0,
  RTL = false,
  mode = 'normal',
  onChange = vi.fn(),
  swiperRef,
}: {
  itemWidth?: number
  itemHeight?: number
  spaceBetween?: number
  RTL?: boolean | 'lynx-rtl'
  mode?: 'normal' | 'custom'
  onChange?: (index: number) => void
  swiperRef?: { current: SwiperRef | null }
}) {
  return (
    <Swiper
      ref={swiperRef}
      data={[0, 1, 2]}
      itemWidth={itemWidth}
      itemHeight={itemHeight}
      containerWidth={100}
      RTL={RTL}
      mode={mode}
      experimentalHorizontalSwipeOnly
      modeConfig={{ align: 'start', spaceBetween }}
      onChange={onChange}
    >
      {() => (
        <SwiperItem>
          <view />
        </SwiperItem>
      )}
    </Swiper>
  )
}

it('skips main-thread item style writes on mount and updates only changed properties', async () => {
  const addStyle = vi.spyOn(
    lynxTestingEnv.mainThread.globalThis,
    '__AddInlineStyle',
  )
  try {
    const { container, rerender } = render(
      swiperElement({ spaceBetween: 12 }),
    )
    await act(() => Promise.resolve())

    const firstItem = container.querySelector<HTMLElement>(
      '.lynx-ui-swiper__item',
    )!
    expect(firstItem.style.width).toBe('100px')
    expect(firstItem.style.height).toBe('60px')
    expect(firstItem.style.marginRight).toBe('12px')
    expect(addStyle).not.toHaveBeenCalled()

    const itemWrites = () =>
      addStyle.mock.calls
        .filter(([element]) => element === firstItem)
        .map(([, key, value]) => [key, value])

    addStyle.mockClear()
    rerender(swiperElement({ itemWidth: 110, spaceBetween: 12 }))
    await act(() => Promise.resolve())
    expect(itemWrites()).toEqual([['width', '110px']])

    addStyle.mockClear()
    rerender(swiperElement({ itemWidth: 110, spaceBetween: 18 }))
    await act(() => Promise.resolve())
    expect(itemWrites()).toEqual([['margin-right', '18px']])

    addStyle.mockClear()
    rerender(swiperElement({ itemWidth: 110, spaceBetween: 18, RTL: true }))
    await act(() => Promise.resolve())
    expect(itemWrites().sort()).toEqual([
      ['margin-left', '18px'],
      ['margin-right', '0px'],
    ])
  } finally {
    addStyle.mockRestore()
  }
})

it('keeps spacing on one side across RTL transitions', async () => {
  const { container, rerender } = render(
    swiperElement({ RTL: true, spaceBetween: 12 }),
  )
  const item = container.querySelector<HTMLElement>('.lynx-ui-swiper__item')!
  await act(() => Promise.resolve())
  expect(item.style.marginLeft).toBe('12px')
  expect(item.style.marginRight).toBe('')
  expect(item.style.marginInlineEnd).toBe('')

  rerender(swiperElement({ RTL: 'lynx-rtl', spaceBetween: 12 }))
  await act(() => Promise.resolve())
  expect(container.querySelector('.lynx-ui-swiper__item')).toBe(item)
  expect(item.style.marginLeft).toBe('0px')
  expect(item.style.marginRight).toBe('12px')

  rerender(swiperElement({ RTL: false, spaceBetween: 18 }))
  await act(() => Promise.resolve())
  expect(item.style.marginRight).toBe('18px')

  rerender(swiperElement({ RTL: true, spaceBetween: 18 }))
  await act(() => Promise.resolve())
  expect(item.style.marginRight).toBe('0px')
  expect(item.style.marginLeft).toBe('18px')
})

it('skips item margins on mount and updates in custom mode', async () => {
  const addStyle = vi.spyOn(
    lynxTestingEnv.mainThread.globalThis,
    '__AddInlineStyle',
  )
  try {
    const { container, rerender } = render(
      swiperElement({ mode: 'custom', spaceBetween: 12 }),
    )
    await act(() => Promise.resolve())
    const item = container.querySelector<HTMLElement>('.lynx-ui-swiper__item')!
    expect(item.style.position).toBe('absolute')
    expect(item.style.marginRight).toBe('')
    expect(item.style.marginLeft).toBe('')
    const itemWrites = () =>
      addStyle.mock.calls
        .filter(([element]) => element === item)
        .map(([, key, value]) => [key, value])

    expect(itemWrites()).toEqual([])

    rerender(swiperElement({ mode: 'custom', spaceBetween: 20, RTL: true }))
    await act(() => Promise.resolve())
    expect(itemWrites()).toEqual([])

    rerender(
      swiperElement({
        mode: 'custom',
        itemWidth: 120,
        spaceBetween: 20,
        RTL: true,
      }),
    )
    await act(() => Promise.resolve())
    expect(itemWrites()).toEqual([['width', '120px']])
  } finally {
    addStyle.mockRestore()
  }
})

it('skips rAF on vertical release and exact page landings while updating onChange', async () => {
  const onChange = vi.fn()
  const swiperRef: { current: SwiperRef | null } = { current: null }
  const { container } = render(swiperElement({ onChange, swiperRef }))
  const root = container.querySelector('.lynx-ui-swiper__root')!
  const mainGlobal = lynxTestingEnv.mainThread.globalThis
  const frame = vi.fn<(callback: FrameRequestCallback) => number>(() => 1)
  const original = mainGlobal.requestAnimationFrame
  mainGlobal.requestAnimationFrame = frame
  try {
    // Vertical drag while settled should not schedule animation frames.
    fireEvent.touchstart(root, { touches: [], detail: { x: 100, y: 0 } })
    fireEvent.touchmove(root, { touches: [], detail: { x: 100, y: 80 } })
    fireEvent.touchend(root, { touches: [], detail: { x: 100, y: 80 } })
    expect(frame).not.toHaveBeenCalled()
    expect(onChange).not.toHaveBeenCalled()

    // Single-move horizontal drag landing exactly on page 1 updates index without rAF.
    fireEvent.touchstart(root, { touches: [], detail: { x: 100, y: 0 } })
    fireEvent.touchmove(root, { touches: [], detail: { x: 0, y: 0 } })
    fireEvent.touchend(root, { touches: [], detail: { x: 0, y: 0 } })
    expect(frame).not.toHaveBeenCalled()
    await act(() => Promise.resolve())
    expect(onChange).toHaveBeenCalledWith(1)

    // No-op animated swipeTo at the current index should also skip rAF.
    await act(async () => {
      swiperRef.current?.swipeTo(1, { animate: true })
      await Promise.resolve()
    })
    expect(frame).not.toHaveBeenCalled()

    // Partial horizontal drag still animates to snap, and interrupted snap still finishes.
    fireEvent.touchstart(root, { touches: [], detail: { x: 100, y: 0 } })
    fireEvent.touchmove(root, { touches: [], detail: { x: 40, y: 0 } })
    fireEvent.touchend(root, { touches: [], detail: { x: 40, y: 0 } })
    expect(frame).toHaveBeenCalledTimes(1)

    fireEvent.touchstart(root, { touches: [], detail: { x: 100, y: 0 } })
    fireEvent.touchmove(root, { touches: [], detail: { x: 100, y: 80 } })
    fireEvent.touchend(root, { touches: [], detail: { x: 100, y: 80 } })
    expect(frame).toHaveBeenCalledTimes(2)
  } finally {
    mainGlobal.requestAnimationFrame = original
  }
})

it('cancels a pending swipe when the next request targets the current page', async () => {
  const swiperRef: { current: SwiperRef | null } = { current: null }
  render(swiperElement({ swiperRef }))
  const mainGlobal = lynxTestingEnv.mainThread.globalThis
  const frameId = 42
  const request = vi.spyOn(mainGlobal, 'requestAnimationFrame').mockReturnValue(
    frameId,
  )
  const cancel = vi.spyOn(mainGlobal, 'cancelAnimationFrame')
  try {
    await act(async () => {
      swiperRef.current!.swipeNext()
      await Promise.resolve()
    })
    expect(request).toHaveBeenCalledTimes(1)
    expect(cancel).not.toHaveBeenCalled()

    await act(async () => {
      swiperRef.current!.swipeTo(0, { animate: true })
      await Promise.resolve()
    })
    expect(cancel).toHaveBeenCalledWith(frameId)
    expect(request).toHaveBeenCalledTimes(1)
  } finally {
    request.mockRestore()
    cancel.mockRestore()
  }
})
