// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { runOnMainThread } from '@lynx-js/react'

import { renderHook } from '@lynx-js/react/testing-library'
import { beforeEach, describe, expect, it } from 'vitest'

import {
  parseScrollInfoAtEnd,
  parseScrollInfoAtStart,
  reconcileSheetGestureRelations,
  setupSheetScrollGestureRelations,
} from './gestureRelations'

beforeEach(() => {
  renderHook(() => null)
})

describe('setupSheetScrollGestureRelations', () => {
  function makeFakeGesture() {
    const waitFor: unknown[] = []
    const continueWith: unknown[] = []
    const simultaneousWith: unknown[] = []
    return {
      waitFor,
      simultaneousWith,
      externalSimultaneous(g: unknown) {
        simultaneousWith.push(g)
      },
      continueWith,
      externalWaitFor(g: unknown) {
        waitFor.push(g)
      },
      externalContinueWith(g: unknown) {
        continueWith.push(g)
      },
    }
  }

  it('observes both recognizers simultaneously', () => {
    const native = makeFakeGesture()
    const pan = { type: 'pan' }
    setupSheetScrollGestureRelations(native, pan)
    expect(native.waitFor).toEqual([])
    expect(native.continueWith).toEqual([])
    expect(native.simultaneousWith).toContain(pan)
  })

  it('each relation appears exactly once (idempotent) without mutating matching relations', () => {
    const native = makeFakeGesture()
    const pan = { type: 'pan' }
    expect(setupSheetScrollGestureRelations(native, pan)).toBe(true)
    const initialArray = native.simultaneousWith
    expect(setupSheetScrollGestureRelations(native, pan)).toBe(false)
    expect(setupSheetScrollGestureRelations(native, pan)).toBe(false)
    expect(native.simultaneousWith).toBe(initialArray)
    expect(native.simultaneousWith.filter(g => g === pan).length).toBe(1)
  })

  it('removes the content dependency when only the handle can drag', () => {
    const native = makeFakeGesture()
    setupSheetScrollGestureRelations(native, { id: 1 })
    setupSheetScrollGestureRelations(native)
    expect(native.waitFor).toEqual([])
    expect(native.continueWith).toEqual([])
    expect(native.simultaneousWith).toEqual([])
  })

  it('replaces external relations and deduplicates cloned recognizers', () => {
    const pan = {
      ...makeFakeGesture(),
      simultaneousWith: [] as unknown[],
      externalSimultaneous(g: unknown) {
        pan.simultaneousWith.push(g)
      },
    }
    reconcileSheetGestureRelations(pan, { waitFor: [{ id: 1 }, { id: 1 }] })
    expect(pan.waitFor).toHaveLength(1)
    reconcileSheetGestureRelations(pan, { simultaneousWith: [{ id: 2 }] })
    expect(pan.waitFor).toEqual([])
    expect(pan.simultaneousWith).toEqual([{ id: 2 }])
    reconcileSheetGestureRelations(pan)
    expect(pan.simultaneousWith).toEqual([])
  })
})

describe('parseScrollInfoAtStart', () => {
  it('vertical: atStart when scrollY <= 0', async () => {
    await expect(
      runOnMainThread(parseScrollInfoAtStart)('bottom', { scrollY: 0 }),
    ).resolves.toBe(true)
    await expect(
      runOnMainThread(parseScrollInfoAtStart)('bottom', { scrollY: -5 }),
    ).resolves.toBe(true)
  })

  it('vertical: not atStart when scrollY > 0', async () => {
    await expect(
      runOnMainThread(parseScrollInfoAtStart)('bottom', { scrollY: 50 }),
    ).resolves.toBe(false)
  })

  it('horizontal: atStart when scrollX <= 0', async () => {
    await expect(
      runOnMainThread(parseScrollInfoAtStart)('left', { scrollX: 0 }),
    ).resolves.toBe(true)
  })

  it('horizontal: not atStart when scrollX > 0', async () => {
    await expect(
      runOnMainThread(parseScrollInfoAtStart)('right', { scrollX: 30 }),
    ).resolves.toBe(false)
  })

  it('returns undefined when offset field absent', async () => {
    await expect(
      runOnMainThread(parseScrollInfoAtStart)('bottom', {}),
    ).resolves.toBeUndefined()
    await expect(
      runOnMainThread(parseScrollInfoAtStart)('bottom', { scrollX: 0 }),
    ).resolves.toBeUndefined()
  })
})

describe('parseScrollInfoAtEnd', () => {
  it('computes vertical end boundary when explicit dimensions are present', async () => {
    await expect(
      runOnMainThread(parseScrollInfoAtEnd)('top', {
        scrollY: 0,
        scrollHeight: 800,
        clientHeight: 300,
      }),
    ).resolves.toBe(false)
    await expect(
      runOnMainThread(parseScrollInfoAtEnd)('top', {
        scrollY: 500,
        scrollHeight: 800,
        clientHeight: 300,
      }),
    ).resolves.toBe(true)
  })

  it('computes horizontal end boundary when explicit dimensions are present', async () => {
    await expect(
      runOnMainThread(parseScrollInfoAtEnd)('left', {
        scrollX: 120,
        scrollWidth: 500,
        clientWidth: 250,
      }),
    ).resolves.toBe(false)
    await expect(
      runOnMainThread(parseScrollInfoAtEnd)('left', {
        scrollX: 250,
        scrollWidth: 500,
        clientWidth: 250,
      }),
    ).resolves.toBe(true)
  })

  it('returns undefined when explicit content or viewport dimensions are absent', async () => {
    await expect(
      runOnMainThread(parseScrollInfoAtEnd)('top', { scrollY: 0 }),
    ).resolves.toBeUndefined()
    await expect(
      runOnMainThread(parseScrollInfoAtEnd)('top', {
        scrollY: 0,
        scrollHeight: 300,
        clientHeight: 0,
      }),
    ).resolves.toBeUndefined()
  })
})
