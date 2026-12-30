// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  runOnBackground,
  runOnMainThread,
  useMainThreadRef,
} from '@lynx-js/react'

import { createMotionValue } from '@lynx-js/motion/mini'
import type { MotionValue } from '@lynx-js/motion/mini'
import { act, renderHook } from '@lynx-js/react/testing-library'
import { describe, expect, it, vi } from 'vitest'

import { useSheetController } from './useSheetController'
import type { SheetTransition } from '../types'

async function setup() {
  const animateTo = vi.fn()
  const onSnapStart = vi.fn()
  const onEntered = vi.fn()
  const onSnapChange = vi.fn()

  const { result } = renderHook(() => {
    const yRef = useMainThreadRef<MotionValue<number>>(
      null as unknown as MotionValue<number>,
    )
    const callbacksMTRef = useMainThreadRef<Array<(() => void) | undefined>>([])
    const targetOverrideQueueMTRef = useMainThreadRef<number[]>([])

    function initMT() {
      'main thread'
      yRef.current = createMotionValue(0)
      callbacksMTRef.current = []
      targetOverrideQueueMTRef.current = []
    }

    function stopAnimationMT() {
      'main thread'
    }

    function animateToMT(
      value: number,
      cb?: () => void,
      config?: SheetTransition,
    ) {
      'main thread'
      callbacksMTRef.current.push(cb)
      runOnBackground(animateTo)(value, config)
    }

    function getTargetForSnap(index: number) {
      'main thread'
      if (targetOverrideQueueMTRef.current.length > 0) {
        return targetOverrideQueueMTRef.current.shift()!
      }
      return [300, 900][index] ?? -1
    }

    function getResolvedSnapPointValues() {
      'main thread'
      return [300, 900]
    }

    function onSnapChangeMT(index: number, value: number) {
      'main thread'
      runOnBackground(onSnapChange)(index, value)
    }

    function onSnapStartMT(index: number, value: number, animated: boolean) {
      'main thread'
      runOnBackground(onSnapStart)(index, value, animated)
    }

    const controller = useSheetController(
      { onEntered },
      {
        yRef,
        stopAnimationMT,
        animateToMT,
        getTargetForSnap,
        getResolvedSnapPointValues,
        onSnapChangeMT,
        onSnapStartMT,
        getPresenceTransitionMT: () => {
          'main thread'
          return { type: 'tween', duration: 400 }
        },
        initialSnap: 0,
      },
    )

    function getPositionMT() {
      'main thread'
      return yRef.current.get()
    }

    function completeAnimationAtMT(callIndex: number) {
      'main thread'
      callbacksMTRef.current[callIndex]?.()
    }

    function queueTargetOverrideMT(value: number) {
      'main thread'
      targetOverrideQueueMTRef.current.push(value)
    }

    return {
      controller,
      initMT,
      getPositionMT,
      completeAnimationAtMT,
      queueTargetOverrideMT,
    }
  })

  await runOnMainThread(result.current.initMT)()

  async function runMT<Args extends unknown[], Return>(
    fn: (...args: Args) => Return,
    ...args: Args
  ): Promise<Return> {
    let output!: Return
    await act(async () => {
      output = await runOnMainThread(fn)(...args)
    })
    return output
  }

  return {
    show: (opts?: { animate?: boolean, animationConfig?: SheetTransition }) =>
      runMT(result.current.controller.showMT, opts),
    close: (opts?: { animate?: boolean, animationConfig?: SheetTransition }) =>
      runMT(result.current.controller.closeMT, opts),
    snapTo: (
      index: number,
      opts?: {
        animate?: boolean
        animationConfig?: SheetTransition
        isEntry?: boolean
        fromClosed?: boolean
      },
    ) => runMT(result.current.controller.snapToMT, index, opts),
    resolvePendingSnap: () =>
      runMT(result.current.controller.resolvePendingSnapMT),
    onDragStart: () => runMT(result.current.controller.onDragStartMT),
    onDragEndClose: (opts?: { animationConfig?: SheetTransition }) =>
      runMT(result.current.controller.onDragEndCloseMT, opts),
    canSettleHandoff: () => runMT(result.current.controller.canSettleHandoffMT),
    getPosition: () => runOnMainThread(result.current.getPositionMT)(),
    completeAnimationAt: (callIndex: number) =>
      runMT(result.current.completeAnimationAtMT, callIndex),
    mockTargetOnce: (value: number) =>
      runMT(result.current.queueTargetOverrideMT, value),
    animateTo,
    onSnapStart,
    onEntered,
    onSnapChange,
  }
}

describe('Sheet snap start notification', () => {
  it('reports a snap interrupting opening before its animation and completes presence', async () => {
    const {
      show,
      snapTo,
      completeAnimationAt,
      animateTo,
      onSnapStart,
      onEntered,
      onSnapChange,
    } = await setup()
    await show()
    expect(onSnapStart).not.toHaveBeenCalled()

    await snapTo(1)
    expect(onSnapStart.mock.calls).toEqual([[1, 900, true]])
    expect(onSnapStart.mock.invocationCallOrder[0]).toBeLessThan(
      animateTo.mock.invocationCallOrder[1]!,
    )
    await completeAnimationAt(1)
    expect(onSnapChange).toHaveBeenCalledWith(1, 900)
    expect(onEntered).toHaveBeenCalledTimes(1)
  })

  it('reports repeated and immediate snaps but excludes entry adjustments and closing', async () => {
    const {
      show,
      snapTo,
      close,
      completeAnimationAt,
      getPosition,
      onSnapStart,
    } = await setup()
    await show()
    await completeAnimationAt(0)
    await snapTo(0)
    await snapTo(0, { animate: false })
    expect(onSnapStart.mock.calls).toEqual([[0, 300, true], [0, 300, false]])
    await expect(getPosition()).resolves.toBe(300)
    await snapTo(0, { isEntry: true })
    await close({ animate: false })
    expect(onSnapStart).toHaveBeenCalledTimes(2)
  })

  it('waits for fit measurement and preserves the immediate option', async () => {
    const {
      show,
      snapTo,
      resolvePendingSnap,
      completeAnimationAt,
      mockTargetOnce,
      onSnapStart,
    } = await setup()
    await show()
    await completeAnimationAt(0)
    await mockTargetOnce(-1)
    await snapTo(1, { animate: false })
    expect(onSnapStart).not.toHaveBeenCalled()
    await resolvePendingSnap()
    expect(onSnapStart.mock.calls).toEqual([[1, 900, false]])
  })

  it('clears a pending fit snap on closeMT and onDragEndCloseMT even without retargetAnimationMT', async () => {
    const {
      show,
      snapTo,
      close,
      onDragEndClose,
      resolvePendingSnap,
      completeAnimationAt,
      mockTargetOnce,
      animateTo,
      onSnapStart,
    } = await setup()
    await show()
    await completeAnimationAt(0)

    await mockTargetOnce(-1)
    await snapTo(1)
    await close({ animate: false })
    animateTo.mockClear()
    onSnapStart.mockClear()
    await resolvePendingSnap()
    expect(animateTo).not.toHaveBeenCalled()
    expect(onSnapStart).not.toHaveBeenCalled()

    await show({ animate: false })
    await mockTargetOnce(-1)
    await snapTo(1)
    await onDragEndClose()
    animateTo.mockClear()
    onSnapStart.mockClear()
    await resolvePendingSnap()
    expect(animateTo).not.toHaveBeenCalled()
    expect(onSnapStart).not.toHaveBeenCalled()
  })

  it('allows showMT({ animate: false }) to override an in-flight Entering animation immediately', async () => {
    const { show, getPosition, onEntered } = await setup()
    await show()
    await expect(getPosition()).resolves.toBe(0)

    await show({ animate: false })
    await expect(getPosition()).resolves.toBe(300)
    expect(onEntered).toHaveBeenCalledTimes(1)
  })

  it('notifies onSnapStartMT when snapToMT opens from closed directly to a non-initialSnap index', async () => {
    const { snapTo, completeAnimationAt, onSnapStart, onEntered } =
      await setup()
    await snapTo(1)
    expect(onSnapStart.mock.calls).toEqual([[1, 900, true]])
    await completeAnimationAt(0)
    expect(onEntered).toHaveBeenCalledTimes(1)
  })

  it('gates passive handoff settlement when closeMT or snapToMT supersedes the gesture', async () => {
    const {
      show,
      close,
      snapTo,
      onDragStart,
      canSettleHandoff,
      completeAnimationAt,
    } = await setup()
    await show({ animate: false })
    await expect(canSettleHandoff()).resolves.toBe(false)

    await onDragStart()
    await expect(canSettleHandoff()).resolves.toBe(true)

    await close()
    await expect(canSettleHandoff()).resolves.toBe(false)
    await completeAnimationAt(0)
    await expect(canSettleHandoff()).resolves.toBe(false)

    await show({ animate: false })
    await onDragStart()
    await expect(canSettleHandoff()).resolves.toBe(true)
    await snapTo(1)
    await expect(canSettleHandoff()).resolves.toBe(false)
  })
})
