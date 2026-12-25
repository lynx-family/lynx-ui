// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { runOnMainThread } from '@lynx-js/react'

import { renderHook } from '@lynx-js/react/testing-library'
import type { MainThread } from '@lynx-js/types'
import { beforeEach, describe, expect, it } from 'vitest'

import {
  getDefaultClaimedGestureAngles,
  getDefaultRubberBand,
  getFitSnapBounds,
  getMainAxisLayoutSize,
  getMainAxisSize,
  getMaxSnapSize,
  getNextMainAxisOffset,
  getSheetTransform,
  isFitSnapPoint,
  resolveSheetSide,
  toPxJS,
} from './direction'
import { syncMainThreadStyleKeyMT } from './styleSync'
import type { MainThreadStyleSyncState } from './styleSync'

beforeEach(() => {
  renderHook(() => null)
})

it('tracks only the last node weakly when refs reattach', async () => {
  const result = await runOnMainThread(() => {
    'main thread'
    const state: MainThreadStyleSyncState = {
      nodeKey: null,
      styleKey: undefined,
    }
    const first = {}
    const attach = (element: object, style: string) =>
      syncMainThreadStyleKeyMT(
        state,
        { element } as unknown as MainThread.Element,
        style,
      )
    const initial = attach(first, 'a')
    const weak = state.nodeKey instanceof WeakSet && state.nodeKey.has(first)
    const rebound = attach(first, 'a')
    const changed = attach(first, 'b')
    const replaced = attach({}, 'b')
    const restored = attach(first, 'b')
    return { weak, initial, rebound, changed, replaced, restored }
  })()
  expect(result).toMatchObject({
    weak: true,
    initial: { isFirstAttach: true, isNewNode: true },
    rebound: { isNewNode: false, styleResetByReact: false },
    changed: { isNewNode: false, styleResetByReact: true },
    replaced: { isFirstAttach: false, isNewNode: true },
    restored: { isNewNode: true },
  })
})

describe('sheet side utils', () => {
  it('resolves logical sides from enableRTL', () => {
    expect(resolveSheetSide('start', false)).toBe('left')
    expect(resolveSheetSide('end', false)).toBe('right')
    expect(resolveSheetSide('start', true)).toBe('right')
    expect(resolveSheetSide('end', true)).toBe('left')
    expect(resolveSheetSide('top', true)).toBe('top')
    expect(resolveSheetSide('bottom', true)).toBe('bottom')
    expect(resolveSheetSide('left', true)).toBe('left')
    expect(resolveSheetSide('right', true)).toBe('right')
  })

  it('resolves percent snap points against height for bottom sheets', () => {
    expect(toPxJS('50%', 800)).toBe(400)
  })

  it('resolves percent snap points against width for drawers', () => {
    expect(toPxJS('75%', 360)).toBe(270)
  })

  it('identifies bounded and unbounded fit snap points', () => {
    expect(isFitSnapPoint('fit')).toBe(true)
    expect(isFitSnapPoint(' fit ')).toBe(true)
    expect(isFitSnapPoint({ fit: { min: 166, max: '73%' } })).toBe(true)
    expect(isFitSnapPoint({ fit: {} })).toBe(true)
    expect(isFitSnapPoint('50%')).toBe(false)
    expect(isFitSnapPoint(320)).toBe(false)

    expect(getFitSnapBounds('fit')).toBeUndefined()
    expect(getFitSnapBounds({ fit: { min: 166, max: '73%' } })).toEqual({
      min: 166,
      max: '73%',
    })
    expect(toPxJS({ fit: { min: 166, max: '73%' } }, 800)).toBe(-1)
  })

  it('reads the correct viewport basis for each resolved side', () => {
    expect(
      getMainAxisSize('top', { screenHeight: 800, screenWidth: 360 }),
    ).toBe(800)
    expect(
      getMainAxisSize('bottom', { screenHeight: 800, screenWidth: 360 }),
    ).toBe(800)
    expect(
      getMainAxisSize('left', { screenHeight: 800, screenWidth: 360 }),
    ).toBe(360)
    expect(
      getMainAxisSize('right', { screenHeight: 800, screenWidth: 360 }),
    ).toBe(360)
  })

  it('reads fit layout from height for vertical sheets', async () => {
    await expect(
      runOnMainThread(getMainAxisLayoutSize)('top', {
        detail: { height: 420, width: 260 },
      }),
    ).resolves.toBe(420)
    await expect(
      runOnMainThread(getMainAxisLayoutSize)('bottom', {
        detail: { height: 420, width: 260 },
      }),
    ).resolves.toBe(420)
  })

  it('reads fit layout from width for drawers', async () => {
    await expect(
      runOnMainThread(getMainAxisLayoutSize)('left', {
        detail: { height: 420, width: 260 },
      }),
    ).resolves.toBe(260)
  })

  it('uses the highest resolved snap point as the stable layout size', () => {
    expect(getMaxSnapSize([400, 800])).toBe(800)
    expect(getMaxSnapSize([400, -1, 800], 520)).toBe(800)
    expect(getMaxSnapSize([400, -1, 800], 920)).toBe(920)
  })

  it('uses vertical gesture angles for vertical sheets', () => {
    expect(getDefaultClaimedGestureAngles('top')).toEqual([
      [-134, -46],
      [46, 134],
    ])
    expect(getDefaultClaimedGestureAngles('bottom')).toEqual([
      [-134, -46],
      [46, 134],
    ])
  })

  it('uses horizontal gesture angles for drawers', () => {
    expect(getDefaultClaimedGestureAngles('right')).toEqual([
      [-45, 45],
      [135, -135],
    ])
  })

  it('enables rubber band by default only for vertical sheets', () => {
    expect(getDefaultRubberBand('top')).toBe(true)
    expect(getDefaultRubberBand('bottom')).toBe(true)
    expect(getDefaultRubberBand('left')).toBe(false)
    expect(getDefaultRubberBand('right')).toBe(false)
  })

  it('applies drag deltas with the correct sign', async () => {
    await expect(runOnMainThread(getNextMainAxisOffset)('top', 120, 30))
      .resolves.toBe(150)
    await expect(runOnMainThread(getNextMainAxisOffset)('left', 120, 30))
      .resolves.toBe(150)
    await expect(runOnMainThread(getNextMainAxisOffset)('right', 120, 30))
      .resolves.toBe(90)
    await expect(runOnMainThread(getNextMainAxisOffset)('bottom', 120, 30))
      .resolves.toBe(90)
  })

  it('computes the expected transforms for each resolved side', async () => {
    await expect(runOnMainThread(getSheetTransform)('top', 120)).resolves.toBe(
      'translate(0px, 120px)',
    )
    await expect(runOnMainThread(getSheetTransform)('bottom', 120)).resolves
      .toBe(
        'translate(0px, -120px)',
      )
    await expect(runOnMainThread(getSheetTransform)('left', 120)).resolves.toBe(
      'translate(120px, 0px)',
    )
    await expect(runOnMainThread(getSheetTransform)('right', 120)).resolves
      .toBe(
        'translate(-120px, 0px)',
      )
  })
})
