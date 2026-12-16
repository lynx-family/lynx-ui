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

function renderSwiper(spaceBetween = 0, onChange = vi.fn()) {
  return render(
    <Swiper
      data={[0, 1, 2]}
      itemWidth={100}
      itemHeight={60}
      containerWidth={100}
      experimentalHorizontalSwipeOnly
      modeConfig={{ align: 'start', spaceBetween }}
      onChange={onChange}
    >
      {() => (
        <SwiperItem>
          <view />
        </SwiperItem>
      )}
    </Swiper>,
  )
}

it('applies item spacing with the native logical margin property', async () => {
  const addStyle = vi.spyOn(
    lynxTestingEnv.mainThread.globalThis,
    '__AddInlineStyle',
  )
  try {
    renderSwiper(12)
    await act(() => Promise.resolve())
    expect(addStyle).toHaveBeenCalledWith(
      expect.anything(),
      'margin-inline-end',
      '12px',
    )
  } finally {
    addStyle.mockRestore()
  }
})

it('skips animation after a vertical drag but finishes a single-move page change', async () => {
  const onChange = vi.fn()
  const { container } = renderSwiper(0, onChange)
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
