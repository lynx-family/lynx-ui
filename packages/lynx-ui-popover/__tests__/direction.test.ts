// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { describe, expect, it, vi } from 'vitest'

import { computePosition } from '../src/floating/computePosition'
import { offset } from '../src/floating/offset'
import { popoverPlatform } from '../src/floating/platform'
import { size } from '../src/floating/size'

vi.mock('@lynx-js/lynx-ui-common', () => ({
  log: vi.fn(),
  screenHeight: 640,
  screenWidth: 320,
}))

const reference = { x: 100, y: 100, width: 40, height: 20 }
const floating = { x: 0, y: 0, width: 100, height: 50 }
const arrow = { x: 0, y: 0, width: 0, height: 0 }

describe('Popover logical alignment', () => {
  it.each(
    [
      [undefined, 0, -60, 5],
      [false, 0, -60, 5],
      [true, -60, 0, -5],
    ] as const,
  )('positions with enableRTL=%s', async (enableRTL, start, end, dx) => {
    const platform = popoverPlatform(
      floating,
      reference,
      arrow,
      undefined,
      enableRTL,
    )
    for (const side of ['top', 'bottom'] as const) {
      for (const alignment of ['start', 'end'] as const) {
        const { x } = await computePosition(reference, floating, {
          platform,
          placement: `${side}-${alignment}`,
          middleware: [offset({ crossAxis: 5 })],
        })
        expect(x).toBe((alignment === 'start' ? start : end) + dx)
      }
    }
    for (const side of ['left', 'right'] as const) {
      for (const alignment of ['start', 'end'] as const) {
        const { x, y } = await computePosition(reference, floating, {
          platform,
          placement: `${side}-${alignment}`,
          middleware: [offset({ crossAxis: 5 })],
        })
        expect(x).toBe(side === 'left' ? -100 : 40)
        expect(y).toBe(alignment === 'start' ? 5 : -25)
      }
    }
    const { middlewareData } = await computePosition(reference, floating, {
      platform,
      placement: 'bottom-start',
      middleware: [size()],
    })
    expect(middlewareData.size?.availableWidth).toBe(enableRTL ? 140 : 220)
  })
})
