// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { runOnMainThread } from '@lynx-js/react'

import { renderHook } from '@lynx-js/react/testing-library'
import type { MainThread } from '@lynx-js/types'
import { afterEach, expect, it, vi } from 'vitest'

import type { SheetSide } from '../types'
import { useSheetSurface } from './useSheetSurface'
import { useSnap } from './useSnap'

afterEach(() => {
  vi.restoreAllMocks()
})

it('explains each conflicting iOS configuration once across rerenders and remounts', () => {
  SystemInfo.platform = 'iOS'
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  const mount = (side: SheetSide, customSurface: boolean) =>
    renderHook(() => {
      const surface = useSheetSurface()
      return useSnap({
        iosUIKitMotion: true,
        side,
        surface: customSurface ? surface : undefined,
        snapPoints: [400],
      })
    })

  const right = mount('right', false)
  expect(right.result.current.onNativeAnimationStartMT).toBeUndefined()
  right.rerender()
  right.unmount()
  mount('right', false).unmount()
  expect(warn).toHaveBeenCalledTimes(1)
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('side="right"'))

  mount('bottom', true).unmount()
  expect(warn).toHaveBeenCalledWith(
    expect.stringContaining('uses a custom surface'),
  )
  mount('top', true).unmount()
  expect(warn).toHaveBeenCalledWith(
    expect.stringContaining('side="top" and a custom surface'),
  )
  expect(warn).toHaveBeenCalledTimes(3)
})

it('allows an iOS spring override and silently uses standard motion on Android or without opt-in', () => {
  const warn = vi.spyOn(console, 'warn')
  const mount = (side: SheetSide, requested: boolean) =>
    renderHook(() =>
      useSnap({
        iosUIKitMotion: requested,
        side,
        snapPoints: [400],
        snapAnimation: { type: 'spring', stiffness: 200, damping: 60 },
      })
    )
  SystemInfo.platform = 'iOS'
  expect(mount('bottom', true).result.current.onNativeAnimationStartMT)
    .toBeDefined()
  expect(mount('left', false).result.current.onNativeAnimationStartMT)
    .toBeUndefined()
  SystemInfo.platform = 'Android'
  expect(mount('top', true).result.current.onNativeAnimationStartMT)
    .toBeUndefined()
  expect(warn).not.toHaveBeenCalled()
})

it('reports a missing element animation API once and ignores a detached element', async () => {
  SystemInfo.platform = 'iOS'
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  const { result } = renderHook(() => {
    const { setSheetMTRef } = useSnap({
      iosUIKitMotion: true,
      snapPoints: [400],
    })
    return (attached: boolean) => {
      'main thread'
      setSheetMTRef(
        attached
          ? {
            setStyleProperties: () => undefined,
          } as unknown as MainThread.Element
          : null,
      )
    }
  })
  const attach = runOnMainThread(result.current)
  await attach(false)
  expect(warn).not.toHaveBeenCalled()
  await attach(true)
  await attach(true)
  expect(warn).toHaveBeenCalledTimes(1)
  expect(warn).toHaveBeenCalledWith(
    expect.stringContaining('the host does not expose element.animate()'),
  )
})
