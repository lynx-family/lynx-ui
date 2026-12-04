// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { runOnMainThread } from '@lynx-js/react'

import { renderHook } from '@lynx-js/react/testing-library'
import { beforeEach, describe, expect, it } from 'vitest'

import {
  normalizeSheetScrollHandoff,
  resolveNestedScrollOwner,
} from './nestedScroll'

const base = {
  position: 400,
  maximumPosition: 800,
  contentAtStart: true,
}

beforeEach(() => {
  renderHook(() => null)
})

describe('resolveNestedScrollOwner', () => {
  it('expands the Sheet fully before scrolling content', async () => {
    await expect(
      runOnMainThread(resolveNestedScrollOwner)({ ...base, delta: 20 }),
    ).resolves.toBe('sheet')
    await expect(
      runOnMainThread(resolveNestedScrollOwner)({
        ...base,
        delta: 20,
        position: 800,
      }),
    ).resolves.toBe('content')
  })

  it('collapses only when content is known to be at its start', async () => {
    await expect(
      runOnMainThread(resolveNestedScrollOwner)({ ...base, delta: -20 }),
    ).resolves.toBe('sheet')
    await expect(
      runOnMainThread(resolveNestedScrollOwner)({
        ...base,
        contentAtStart: false,
        delta: -20,
      }),
    ).resolves.toBe('content')
    await expect(
      runOnMainThread(resolveNestedScrollOwner)({
        ...base,
        position: 600,
        sheetDragging: true,
        sheetDragFloor: 400,
        contentAtStart: false,
        delta: -20,
      }),
    ).resolves.toBe('content')
    await expect(
      runOnMainThread(resolveNestedScrollOwner)({
        ...base,
        contentAtStart: undefined,
        delta: -20,
      }),
    ).resolves.toBe('content')
  })

  it('keeps a known non-scrollable target with the Sheet', async () => {
    await expect(
      runOnMainThread(resolveNestedScrollOwner)({
        ...base,
        position: 800,
        contentAtEnd: true,
        delta: 20,
      }),
    ).resolves.toBe('sheet')
    await expect(
      runOnMainThread(resolveNestedScrollOwner)({
        ...base,
        position: 800,
        contentAtEnd: false,
        delta: 20,
      }),
    ).resolves.toBe('content')
  })

  it.each([-20, 20])(
    'keeps an over-drag with Sheet while reversing: %s',
    async delta => {
      await expect(
        runOnMainThread(resolveNestedScrollOwner)({
          ...base,
          position: 820,
          sheetDragging: true,
          contentAtStart: false,
          delta,
        }),
      ).resolves.toBe('sheet')
    },
  )

  it('collapses at content end when collapseAtEnd is true (top / left)', async () => {
    await expect(
      runOnMainThread(resolveNestedScrollOwner)({
        ...base,
        collapseAtEnd: true,
        contentAtStart: true,
        contentAtEnd: false,
        delta: -20,
      }),
    ).resolves.toBe('content')
    await expect(
      runOnMainThread(resolveNestedScrollOwner)({
        ...base,
        collapseAtEnd: true,
        contentAtStart: false,
        contentAtEnd: true,
        delta: -20,
      }),
    ).resolves.toBe('sheet')
    await expect(
      runOnMainThread(resolveNestedScrollOwner)({
        ...base,
        collapseAtEnd: true,
        contentAtStart: false,
        contentAtEnd: undefined,
        delta: -20,
      }),
    ).resolves.toBe('content')
  })

  it('keeps stationary updates with content', async () => {
    await expect(
      runOnMainThread(resolveNestedScrollOwner)({ ...base, delta: 0 }),
    ).resolves.toBe('content')
  })

  it('normalizes public scrollHandoff values', () => {
    expect(normalizeSheetScrollHandoff()).toBe('always')
    expect(normalizeSheetScrollHandoff(true)).toBe('always')
    expect(normalizeSheetScrollHandoff(false)).toBe('none')
    expect(normalizeSheetScrollHandoff('expand-only')).toBe('expand-only')
    expect(normalizeSheetScrollHandoff('edge-collapse')).toBe('edge-collapse')
  })

  it('expand-only expands on positive delta and keeps negative delta in content except active pull-back', async () => {
    await expect(
      runOnMainThread(resolveNestedScrollOwner)({
        ...base,
        delta: 20,
        scrollHandoff: 'expand-only',
      }),
    ).resolves.toBe('sheet')
    await expect(
      runOnMainThread(resolveNestedScrollOwner)({
        ...base,
        delta: -20,
        scrollHandoff: 'expand-only',
      }),
    ).resolves.toBe('content')
    await expect(
      runOnMainThread(resolveNestedScrollOwner)({
        ...base,
        position: 800,
        contentAtEnd: true,
        delta: -20,
        scrollHandoff: 'expand-only',
      }),
    ).resolves.toBe('content')
    await expect(
      runOnMainThread(resolveNestedScrollOwner)({
        ...base,
        position: 600,
        sheetDragging: true,
        sheetDragFloor: 400,
        delta: -20,
        scrollHandoff: 'expand-only',
      }),
    ).resolves.toBe('sheet')
    await expect(
      runOnMainThread(resolveNestedScrollOwner)({
        ...base,
        position: 400,
        sheetDragging: true,
        sheetDragFloor: 400,
        delta: -20,
        scrollHandoff: 'expand-only',
      }),
    ).resolves.toBe('content')
  })

  it('edge-collapse blocks collapse after leaving the collapse boundary during the same touch', async () => {
    await expect(
      runOnMainThread(resolveNestedScrollOwner)({
        ...base,
        delta: -20,
        scrolledFromCollapseEdge: false,
        scrollHandoff: 'edge-collapse',
      }),
    ).resolves.toBe('sheet')
    await expect(
      runOnMainThread(resolveNestedScrollOwner)({
        ...base,
        delta: -20,
        scrolledFromCollapseEdge: true,
        scrollHandoff: 'edge-collapse',
      }),
    ).resolves.toBe('content')
    await expect(
      runOnMainThread(resolveNestedScrollOwner)({
        ...base,
        collapseAtEnd: true,
        contentAtStart: false,
        contentAtEnd: true,
        delta: -20,
        scrolledFromCollapseEdge: true,
        scrollHandoff: 'edge-collapse',
      }),
    ).resolves.toBe('content')
  })

  it('none keeps both directions in content unless unwinding an active over-drag', async () => {
    await expect(
      runOnMainThread(resolveNestedScrollOwner)({
        ...base,
        delta: 20,
        scrollHandoff: 'none',
      }),
    ).resolves.toBe('content')
    await expect(
      runOnMainThread(resolveNestedScrollOwner)({
        ...base,
        delta: -20,
        scrollHandoff: 'none',
      }),
    ).resolves.toBe('content')
    await expect(
      runOnMainThread(resolveNestedScrollOwner)({
        ...base,
        position: 800,
        contentAtEnd: true,
        delta: 20,
        scrollHandoff: 'none',
      }),
    ).resolves.toBe('content')
  })
})
