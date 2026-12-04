// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { runOnMainThread } from '@lynx-js/react'

import { renderHook } from '@lynx-js/react/testing-library'
import { beforeEach, describe, expect, it } from 'vitest'

import {
  createSheetDragState,
  getRubberBandConfig,
  moveSheetDrag,
} from './sheetDrag'

beforeEach(() => {
  renderHook(() => null)
})

async function start(
  position = 900,
  rubberBand: Parameters<typeof createSheetDragState>[2] = true,
) {
  const state = await runOnMainThread(createSheetDragState)(
    position,
    [450, 900],
    rubberBand,
    1000,
    false,
  )
  if (!state) throw new Error('Expected resolved snap points')
  return state
}

describe('Sheet drag displacement', () => {
  it.each([1, 2, 20, 200])(
    'is invariant across %s pointer updates',
    async count => {
      const result = await runOnMainThread((steps: number) => {
        'main thread'
        let state = createSheetDragState(900, [450, 900], true, 1000, false)!
        for (let i = 0; i < steps; i++) {
          state = moveSheetDrag(state, 200 / steps)
        }
        const stretched = state
        const unwound = moveSheetDrag(state, -200)
        return {
          rawPosition: stretched.rawPosition,
          position: stretched.position,
          unwoundPosition: unwound.position,
        }
      })(count)
      expect(result.rawPosition).toBeCloseTo(1100)
      expect(result.position).toBeCloseTo(944.4444444444)
      expect(result.unwoundPosition).toBeCloseTo(900)
    },
  )

  it.each([900, 920, 940, 960, 979, 980, 1000, 1100])(
    'preserves a stretched %s position when another drag acquires it',
    async position => {
      const result = await runOnMainThread((pos: number) => {
        'main thread'
        const state = createSheetDragState(pos, [450, 900], true, 1000, false)!
        const same = moveSheetDrag(state, 0) === state
        const next = moveSheetDrag(state, 1)
        const reversed = moveSheetDrag(next, -1)
        return {
          same,
          nextPosition: next.position,
          reversedPosition: reversed.position,
        }
      })(position)
      expect(result.same).toBe(true)
      expect(result.nextPosition).toBeGreaterThan(position)
      expect(result.nextPosition).toBeLessThanOrEqual(position + 1)
      expect(result.reversedPosition).toBeCloseTo(position)
    },
  )

  it('preserves a lower stretched position on drag acquisition', async () => {
    const state = await start(410)
    const next = await runOnMainThread(moveSheetDrag)(state, -1)
    expect(next.position).toBeLessThan(410)
    const reversed = await runOnMainThread(moveSheetDrag)(next, 1)
    expect(reversed.position).toBeCloseTo(410)
  })

  it('does not mutate previously sampled drag state', async () => {
    const result = await runOnMainThread(() => {
      'main thread'
      const state = createSheetDragState(900, [450, 900], true, 1000, false)!
      const next = moveSheetDrag(state, 200)
      return {
        distinct: next !== state,
        rawPosition: state.rawPosition,
        position: state.position,
      }
    })()
    expect(result.distinct).toBe(true)
    expect(result.rawPosition).toBe(900)
    expect(result.position).toBe(900)
  })

  it('drops upper displacement assigned to native scrolling', async () => {
    let state = await start(800)
    state = await runOnMainThread(moveSheetDrag)(state, 300, 900)
    expect(state.position).toBe(900)
    expect(state.rawPosition).toBe(900)
    const reversed = await runOnMainThread(moveSheetDrag)(state, -10, 900)
    expect(reversed.position).toBe(890)
  })

  it('uses the live handoff maximum without applying old upper resistance', async () => {
    const state = await start(800)
    const next = await runOnMainThread(moveSheetDrag)(state, 300, 1000)
    expect(next.position).toBe(1000)
    expect(next.rawPosition).toBe(1000)
  })

  it('drops lower displacement beyond the handoff minimum floor', async () => {
    let state = await start(600)
    state = await runOnMainThread(moveSheetDrag)(state, -300, 900, 450)
    expect(state.position).toBe(450)
    expect(state.rawPosition).toBe(450)
  })

  it('discards invisible over-travel at hard stops when resistance is disabled', async () => {
    let state = await start(900, false)
    state = await runOnMainThread(moveSheetDrag)(state, 200)
    expect(state.position).toBe(900)
    expect(state.rawPosition).toBe(900)
    state = await runOnMainThread(moveSheetDrag)(state, -40)
    expect(state.position).toBe(860)

    let lowerState = await start(450, false)
    lowerState = await runOnMainThread(moveSheetDrag)(lowerState, -120)
    expect(lowerState.position).toBe(450)
    expect(lowerState.rawPosition).toBe(450)
    lowerState = await runOnMainThread(moveSheetDrag)(lowerState, 30)
    expect(lowerState.position).toBe(480)
  })

  it('allows linear dragging below the minimum when dismissal is enabled', async () => {
    const state = await runOnMainThread(createSheetDragState)(
      450,
      [450, 900],
      true,
      1000,
      true,
    )
    if (!state) throw new Error('Expected resolved snap points')
    const next = await runOnMainThread(moveSheetDrag)(state, -200)
    expect(next.position).toBe(250)
  })

  it('ignores unresolved snap points and rejects an unresolved-only drag', async () => {
    await expect(
      runOnMainThread(createSheetDragState)(0, [-1], true, 1000, true),
    ).resolves.toBeNull()
    await expect(
      runOnMainThread(createSheetDragState)(0, [], true, 1000, true),
    ).resolves.toBeNull()
    const state = await runOnMainThread(createSheetDragState)(
      900,
      [-1, 900, 450],
      true,
      1000,
      false,
    )
    expect(state?.minimum).toBe(450)
    expect(state?.maximum).toBe(900)
  })
})

describe('Sheet resistance configuration', () => {
  it.each([
    { maximum: 900, distance: 80 },
    { maximum: 980, distance: 20 },
    { maximum: 1000, distance: 0 },
    { maximum: 1100, distance: 0 },
  ])(
    'bounds default resistance by available space at $maximum',
    async ({ maximum, distance }) => {
      await expect(
        runOnMainThread(getRubberBandConfig)(true, 1000, maximum),
      ).resolves.toEqual({
        enabled: true,
        coeff: 0.5,
        max: distance,
      })
    },
  )

  it('honors explicit resistance and distance', async () => {
    const state = await start(900, { coeff: 0.6, max: 40 })
    const next = await runOnMainThread(moveSheetDrag)(state, 200)
    expect(next.position).toBeCloseTo(930)
  })

  it.each([false, 0, { coeff: 0 }, { max: 0 }])(
    'keeps zero or disabled resistance finite: %j',
    async rubberBand => {
      const state = await start(900, rubberBand)
      const next = await runOnMainThread(moveSheetDrag)(state, 200)
      expect(next.position).toBe(900)
    },
  )

  it('keeps the sampled resistance geometry stable during a drag', async () => {
    const result = await runOnMainThread(() => {
      'main thread'
      const config = { coeff: 0.5, max: 80 }
      let state = createSheetDragState(900, [450, 900], config, 1000, false)!
      state = moveSheetDrag(state, 200)
      config.max = 20
      state = moveSheetDrag(state, 1)
      return { max: state.rubber.max, position: state.position }
    })()
    expect(result.max).toBe(80)
    expect(result.position).toBeGreaterThan(944.4444444444)
  })
})
