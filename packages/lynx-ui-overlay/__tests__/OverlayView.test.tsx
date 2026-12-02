// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { act, render } from '@lynx-js/react/testing-library'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { OverlayView } from '../src'

interface LynxTestingEnvWithRaf {
  backgroundThread: {
    lynx: {
      requestAnimationFrame?: (
        cb: FrameRequestCallback,
      ) => ReturnType<typeof setTimeout>
      cancelAnimationFrame?: (id: ReturnType<typeof setTimeout>) => void
    }
  }
}

describe('OverlayView', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    const env = (globalThis as unknown as {
      lynxTestingEnv: LynxTestingEnvWithRaf
    }).lynxTestingEnv
    env.backgroundThread.lynx.requestAnimationFrame = cb =>
      setTimeout(() => cb(Date.now()), 16)
    env.backgroundThread.lynx.cancelAnimationFrame = id => clearTimeout(id)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('flips visible to true after 2 frames when overlayLevel is provided', async () => {
    const { container } = render(
      <OverlayView id='leveled-overlay' container={true} overlayLevel={2}>
        <text>Content</text>
      </OverlayView>,
    )

    const overlay = container.querySelector('#leveled-overlay')
    expect(overlay?.getAttribute('visible')).toBe('false')

    await act(async () => {
      await vi.advanceTimersByTimeAsync(48)
    })

    expect(overlay?.getAttribute('visible')).toBe('true')
  })

  it('cancels pending delayFrames visibility update if unmounted before frame 2', async () => {
    const { container, unmount } = render(
      <OverlayView id='guard-overlay' container={true} overlayLevel={2}>
        <text>Content</text>
      </OverlayView>,
    )

    expect(container.querySelector('#guard-overlay')?.getAttribute('visible'))
      .toBe('false')

    await act(async () => {
      await vi.advanceTimersByTimeAsync(16)
    })
    unmount()

    await expect(
      act(async () => {
        await vi.advanceTimersByTimeAsync(100)
      }),
    ).resolves.not.toThrow()
  })
})
