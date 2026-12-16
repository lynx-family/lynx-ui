// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { act, fireEvent, render } from '@lynx-js/react/testing-library'
import { expect, it, vi } from 'vitest'

import { Swiper, SwiperItem } from '../src'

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
  spaceBetween = 0,
  RTL = false,
  onChange = vi.fn(),
}: {
  itemWidth?: number
  spaceBetween?: number
  RTL?: boolean | 'lynx-rtl'
  onChange?: (index: number) => void
}) {
  return (
    <Swiper
      data={[0, 1, 2]}
      itemWidth={itemWidth}
      itemHeight={60}
      containerWidth={100}
      RTL={RTL}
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

it('only updates the affected item styles when size or spacing changes', async () => {
  const addStyle = vi.spyOn(
    lynxTestingEnv.mainThread.globalThis,
    '__AddInlineStyle',
  )
  try {
    const { rerender } = render(swiperElement({ spaceBetween: 12 }))
    await act(() => Promise.resolve())
    const item = addStyle.mock.calls.find(([, key]) =>
      key === 'margin-right'
    )![0]
    const itemWrites = () =>
      addStyle.mock.calls
        .filter(([element]) => element === item)
        .map(([, key, value]) => [key, value])

    addStyle.mockClear()
    rerender(swiperElement({ itemWidth: 110, spaceBetween: 12 }))
    await act(() => Promise.resolve())
    expect(itemWrites()).toContainEqual(['width', '110px'])
    expect(itemWrites().some(([key]) => key.startsWith('margin'))).toBe(false)

    addStyle.mockClear()
    rerender(swiperElement({ itemWidth: 110, spaceBetween: 18 }))
    await act(() => Promise.resolve())
    expect(itemWrites()).toEqual([['margin-right', '18px']])

    addStyle.mockClear()
    rerender(swiperElement({ itemWidth: 110, spaceBetween: 18, RTL: true }))
    await act(() => Promise.resolve())
    expect(itemWrites().sort()).toEqual([['margin-left', '18px'], [
      'margin-right',
      '0px',
    ]])
  } finally {
    addStyle.mockRestore()
  }
})

it('keeps spacing on one side when a mounted swiper changes direction', async () => {
  const { container, rerender } = render(
    swiperElement({ RTL: true, spaceBetween: 12 }),
  )
  const item = container.querySelector<HTMLElement>('.lynx-ui-swiper__item')!
  await act(() => Promise.resolve())
  expect(item.style.marginLeft).toBe('12px')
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

it('skips animation after a vertical drag but finishes a single-move page change', async () => {
  const onChange = vi.fn()
  const { container } = render(swiperElement({ onChange }))
  const root = container.querySelector('.lynx-ui-swiper__root')!
  const mainGlobal = lynxTestingEnv.mainThread.globalThis
  const frame = vi.fn<(callback: FrameRequestCallback) => number>(() => 1)
  const original = mainGlobal.requestAnimationFrame
  mainGlobal.requestAnimationFrame = frame
  try {
    fireEvent.touchstart(root, { touches: [], detail: { x: 100, y: 0 } })
    fireEvent.touchmove(root, { touches: [], detail: { x: 100, y: 80 } })
    fireEvent.touchend(root, { touches: [], detail: { x: 100, y: 80 } })
    expect(frame).not.toHaveBeenCalled()

    fireEvent.touchstart(root, { touches: [], detail: { x: 100, y: 0 } })
    fireEvent.touchmove(root, { touches: [], detail: { x: 0, y: 0 } })
    fireEvent.touchend(root, { touches: [], detail: { x: 0, y: 0 } })
    expect(frame).toHaveBeenCalledTimes(1)
    lynxTestingEnv.switchToMainThread()
    try {
      frame.mock.calls[0][0](16)
    } finally {
      lynxTestingEnv.switchToBackgroundThread()
    }
    await act(() => Promise.resolve())
    expect(onChange).toHaveBeenCalledWith(1)
  } finally {
    mainGlobal.requestAnimationFrame = original
  }
})
