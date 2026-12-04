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
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useSheetAnimation } from './useSheetAnimation'
import type { SheetTransition } from '../types'

interface LynxTestingEnvGlobal {
  switchToMainThread: () => void
  switchToBackgroundThread: () => void
  mainThread: {
    globalThis: typeof globalThis
    lynx: {
      requestAnimationFrame?: typeof requestAnimationFrame
      cancelAnimationFrame?: typeof cancelAnimationFrame
    }
  }
  backgroundThread: {
    globalThis: typeof globalThis
    lynx: {
      requestAnimationFrame?: typeof requestAnimationFrame
      cancelAnimationFrame?: typeof cancelAnimationFrame
    }
  }
}

function getTestingEnv(): LynxTestingEnvGlobal {
  return (globalThis as unknown as { lynxTestingEnv: LynxTestingEnvGlobal })
    .lynxTestingEnv
}

function installFakeAnimationFrames() {
  const env = getTestingEnv()
  const mainRaf = (cb: FrameRequestCallback) =>
    setTimeout(() => {
      const wasBackground = Boolean(
        (globalThis as unknown as { __JS__?: boolean }).__JS__,
      )
      if (wasBackground) env.switchToMainThread()
      try {
        cb(Date.now())
      } finally {
        if (wasBackground) env.switchToBackgroundThread()
      }
    }, 16) as unknown as number
  const bgRaf = (cb: FrameRequestCallback) =>
    setTimeout(() => {
      const wasMain = Boolean(
        (globalThis as unknown as { __LEPUS__?: boolean }).__LEPUS__,
      )
      if (wasMain) env.switchToBackgroundThread()
      try {
        cb(Date.now())
      } finally {
        if (wasMain) env.switchToMainThread()
      }
    }, 16) as unknown as number
  const cancelFrame = (id: number) => clearTimeout(id)
  globalThis.requestAnimationFrame = mainRaf
  globalThis.cancelAnimationFrame = cancelFrame
  env.mainThread.globalThis.requestAnimationFrame = mainRaf
  env.mainThread.globalThis.cancelAnimationFrame = cancelFrame
  env.mainThread.lynx.requestAnimationFrame = mainRaf
  env.mainThread.lynx.cancelAnimationFrame = cancelFrame
  env.backgroundThread.lynx.requestAnimationFrame = bgRaf
  env.backgroundThread.lynx.cancelAnimationFrame = cancelFrame
}

async function advanceTime(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })
}

async function setup(
  defaultConfig: SheetTransition = {
    type: 'tween',
    duration: 400,
  },
) {
  const arrivalSpies = new Map<number, () => void>()
  let nextArrivalId = 0
  const notifyArrival = (id: number) => {
    arrivalSpies.get(id)?.()
  }

  const { result } = renderHook(() => {
    const positionRef = useMainThreadRef<MotionValue<number>>(
      null as unknown as MotionValue<number>,
    )
    const animation = useSheetAnimation(positionRef, defaultConfig)

    function initMT(initial: number) {
      'main thread'
      positionRef.current = createMotionValue(initial)
    }

    function getPositionMT() {
      'main thread'
      return positionRef.current.get()
    }

    function isAnimatingMT() {
      'main thread'
      return positionRef.current.isAnimating()
    }

    function getVelocityMT() {
      'main thread'
      return positionRef.current.getVelocity()
    }

    function setPositionMT(value: number) {
      'main thread'
      positionRef.current.set(value)
    }

    function startAnimationMT(value: number, arrivalId: number | null) {
      'main thread'
      if (arrivalId === null) {
        animation.animateToMT(value)
      } else {
        animation.animateToMT(value, () => {
          'main thread'
          runOnBackground(notifyArrival)(arrivalId)
        })
      }
    }

    return {
      ...animation,
      initMT,
      getPositionMT,
      isAnimatingMT,
      getVelocityMT,
      setPositionMT,
      startAnimationMT,
    }
  })

  await runOnMainThread(result.current.initMT)(450)

  return {
    getPosition: () => runOnMainThread(result.current.getPositionMT)(),
    isAnimating: () => runOnMainThread(result.current.isAnimatingMT)(),
    getVelocity: () => runOnMainThread(result.current.getVelocityMT)(),
    setPosition: (value: number) =>
      runOnMainThread(result.current.setPositionMT)(value),
    animateTo: (value: number, onArrival?: () => void) => {
      let arrivalId: number | null = null
      if (onArrival) {
        arrivalId = ++nextArrivalId
        arrivalSpies.set(arrivalId, onArrival)
      }
      return runOnMainThread(result.current.startAnimationMT)(value, arrivalId)
    },
    stopAnimation: () => runOnMainThread(result.current.stopAnimationMT)(),
    interruptAnimation: () =>
      runOnMainThread(result.current.interruptAnimationMT)(),
    resumeAnimation: () => runOnMainThread(result.current.resumeAnimationMT)(),
  }
}

describe('Sheet animation ownership with the installed motion runtime', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    installFakeAnimationFrames()
  })

  afterEach(() => {
    vi.advanceTimersByTime(0)
    vi.useRealTimers()
  })

  it('completes an appearance animation without an arrival callback', async () => {
    const { getPosition, isAnimating, animateTo } = await setup()
    await animateTo(900)
    await expect(advanceTime(500)).resolves.toBeUndefined()
    await expect(getPosition()).resolves.toBe(900)
    await expect(isAnimating()).resolves.toBe(false)
  })

  it('holds an interrupted snap and completes it only after resuming', async () => {
    const {
      getPosition,
      isAnimating,
      getVelocity,
      animateTo,
      interruptAnimation,
      resumeAnimation,
    } = await setup()
    const complete = vi.fn()
    await animateTo(900, complete)
    await advanceTime(160)
    const held = await getPosition()
    await interruptAnimation()
    await advanceTime(500)
    await expect(getPosition()).resolves.toBe(held)
    await expect(isAnimating()).resolves.toBe(false)
    expect(complete).not.toHaveBeenCalled()
    await resumeAnimation()
    await expect(getPosition()).resolves.toBe(held)
    await expect(getVelocity()).resolves.toBe(0)
    await advanceTime(208)
    expect(complete).not.toHaveBeenCalled()
    await advanceTime(48)
    await expect(getPosition()).resolves.toBe(900)
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('does not report arrival when a drag cancels the animation', async () => {
    const { getPosition, animateTo, stopAnimation, resumeAnimation } =
      await setup()
    const complete = vi.fn()
    await animateTo(900, complete)
    await advanceTime(80)
    await stopAnimation()
    const held = await getPosition()
    await resumeAnimation()
    await advanceTime(500)
    await expect(getPosition()).resolves.toBe(held)
    expect(complete).not.toHaveBeenCalled()
  })

  it('discards the interrupted target when Sheet dragging takes over', async () => {
    const {
      getPosition,
      setPosition,
      animateTo,
      interruptAnimation,
      stopAnimation,
      resumeAnimation,
    } = await setup()
    const complete = vi.fn()
    await animateTo(900, complete)
    await advanceTime(80)
    await interruptAnimation()
    await stopAnimation()
    await setPosition(600)
    await resumeAnimation()
    await advanceTime(500)
    await expect(getPosition()).resolves.toBe(600)
    expect(complete).not.toHaveBeenCalled()
  })

  it('lets a new command replace an interrupted target', async () => {
    const { getPosition, animateTo, interruptAnimation, resumeAnimation } =
      await setup()
    const abandoned = vi.fn()
    const latest = vi.fn()
    await animateTo(900, abandoned)
    await advanceTime(80)
    await interruptAnimation()
    await animateTo(300, latest)
    await resumeAnimation()
    await advanceTime(416)
    await expect(getPosition()).resolves.toBe(300)
    expect(abandoned).not.toHaveBeenCalled()
    expect(latest).toHaveBeenCalledTimes(1)
  })

  it('does not restart a running animation on unrelated touch-up', async () => {
    const { getPosition, animateTo, resumeAnimation } = await setup()
    const complete = vi.fn()
    await animateTo(900, complete)
    await advanceTime(160)
    await resumeAnimation()
    await advanceTime(256)
    await expect(getPosition()).resolves.toBe(900)
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('tolerates repeated interruption and end callbacks', async () => {
    const { getPosition, animateTo, interruptAnimation, resumeAnimation } =
      await setup()
    const complete = vi.fn()
    await animateTo(900, complete)
    await advanceTime(80)
    await interruptAnimation()
    await interruptAnimation()
    await resumeAnimation()
    await advanceTime(160)
    await resumeAnimation()
    await advanceTime(256)
    await expect(getPosition()).resolves.toBe(900)
    expect(complete).toHaveBeenCalledTimes(1)
  })

  it('holds and resumes a real spring without retaining its old velocity', async () => {
    const {
      getPosition,
      getVelocity,
      animateTo,
      interruptAnimation,
      resumeAnimation,
    } = await setup({
      type: 'spring',
      stiffness: 200,
      damping: 60,
      mass: 1,
    })
    const complete = vi.fn()
    await animateTo(900, complete)
    await advanceTime(160)
    const held = await getPosition()
    await interruptAnimation()
    await advanceTime(500)
    await expect(getPosition()).resolves.toBe(held)
    expect(complete).not.toHaveBeenCalled()
    await resumeAnimation()
    await expect(getVelocity()).resolves.toBe(0)
    await advanceTime(5000)
    await expect(getPosition()).resolves.toBeCloseTo(900, 0)
    expect(complete).toHaveBeenCalledTimes(1)
  })
})
