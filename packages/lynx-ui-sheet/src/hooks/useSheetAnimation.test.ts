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
import type { MainThread } from '@lynx-js/types'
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
  useUIKit: boolean | 'reject' = false,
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
    const mover = useMainThreadRef<MainThread.Element | null>(null)
    const writes = useMainThreadRef<string[]>([])
    const animation = useSheetAnimation(
      positionRef,
      () => {
        'main thread'
        return defaultConfig
      },
      useUIKit ? mover : undefined,
    )

    function initMT(initial: number) {
      'main thread'
      positionRef.current = createMotionValue(initial)
      if (useUIKit) {
        mover.current = {
          animate(
            frames: { transform: string }[],
            options: { name: string, fill: string },
          ) {
            'main thread'
            if (useUIKit === 'reject') throw new Error('Unsupported options')
            writes.current.push(
              `${options.name} ${options.fill} to ${
                frames[frames.length - 1].transform
              }`,
            )
            return {
              cancel() {
                'main thread'
                writes.current.push('cancel')
              },
            }
          },
          setStyleProperties(styles: { transform: string }) {
            'main thread'
            writes.current.push(styles.transform)
          },
        } as unknown as MainThread.Element
      }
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
      readWritesMT: () => {
        'main thread'
        return writes.current.slice()
      },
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
    nativeWrites: () => runOnMainThread(result.current.readWritesMT)(),
    nativeOwnsTransform: () =>
      runOnMainThread(result.current.ownsNativeTransformMT)(),
    notifyNativeStart: () =>
      runOnMainThread(result.current.handleNativeStartMT)(
        {
          params: { animation_name: 'sheet-translation' },
        } as MainThread.AnimationEvent,
      ),
    beginDrag: () => runOnMainThread(result.current.stopAnimationMT)('drag'),
    renderDrag: (value: number) =>
      runOnMainThread(result.current.renderDragMT)(value),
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
    vi.restoreAllMocks()
  })

  it('retargets a native drag and release under the same name and commits before clearing the fill', async () => {
    const sheet = await setup({ type: 'tween', duration: 320 }, true)
    await sheet.beginDrag()
    await sheet.setPosition(520)
    await sheet.renderDrag(520)
    expect(await sheet.nativeOwnsTransform()).toBe(true)
    await sheet.animateTo(800)
    await sheet.notifyNativeStart()
    await advanceTime(180)
    expect(await sheet.nativeOwnsTransform()).toBe(true)
    expect(await sheet.nativeWrites()).toEqual([
      'sheet-translation forwards to translate(0px, -520px)',
      'sheet-translation forwards to translate(0px, -800px)',
    ])
    await advanceTime(180)
    expect(await sheet.nativeOwnsTransform()).toBe(false)
    const writes = await sheet.nativeWrites()
    expect(writes.slice(-2)).toEqual([
      'translate(0px, -800px)',
      'cancel',
    ])
  })

  it('commits the held drag position before removing its native fill on stop', async () => {
    const sheet = await setup({ type: 'tween', duration: 320 }, true)
    await sheet.beginDrag()
    await sheet.setPosition(520)
    await sheet.renderDrag(520)
    await sheet.notifyNativeStart()
    await advanceTime(160)
    expect(await sheet.nativeOwnsTransform()).toBe(true)
    await sheet.stopAnimation()
    expect(await sheet.nativeOwnsTransform()).toBe(false)
    const writes = await sheet.nativeWrites()
    expect(writes.slice(-2)).toEqual([
      'translate(0px, -520px)',
      'cancel',
    ])
  })

  it('uses layout for the rest of a drag after a native rejection', async () => {
    const sheet = await setup({ type: 'tween', duration: 320 }, 'reject')
    await sheet.beginDrag()
    await sheet.setPosition(520)
    await sheet.renderDrag(520)
    expect(await sheet.nativeOwnsTransform()).toBe(false)
    await sheet.setPosition(550)
    await sheet.renderDrag(550)
    expect(await sheet.nativeWrites()).toEqual(['translate(0px, -520px)'])
  })

  it('commits a stationary drag without another layout or ownership check', async () => {
    const sheet = await setup({ type: 'tween', duration: 320 }, true)
    await sheet.beginDrag()
    await sheet.setPosition(520)
    await sheet.renderDrag(520)
    await advanceTime(96)
    expect(await sheet.nativeWrites()).toEqual([
      'sheet-translation forwards to translate(0px, -520px)',
      'translate(0px, -520px)',
      'cancel',
    ])
    expect(await sheet.nativeOwnsTransform()).toBe(false)
  })

  it('gives a replacement snap its own confirmation deadline', async () => {
    const sheet = await setup({ type: 'tween', duration: 320 }, true)
    await sheet.beginDrag()
    await sheet.renderDrag(520)
    await advanceTime(64)
    await sheet.animateTo(800)
    await advanceTime(48)
    expect(await sheet.nativeOwnsTransform()).toBe(true)
    await sheet.notifyNativeStart()
    await advanceTime(96)
    expect(await sheet.nativeOwnsTransform()).toBe(true)
  })

  it('returns an unconfirmed drag to layout even when every frame retargets it', async () => {
    const sheet = await setup({ type: 'tween', duration: 320 }, true)
    await sheet.beginDrag()
    for (let i = 1; i <= 7; i++) {
      await sheet.setPosition(450 + i)
      await sheet.renderDrag(450 + i)
      expect(await sheet.nativeOwnsTransform()).toBe(i <= 5)
      await advanceTime(16)
    }
    const writes = await sheet.nativeWrites()
    expect(writes.slice(-2)).toEqual([
      'translate(0px, -455px)',
      'cancel',
    ])
  })

  it('requires a new start event when a confirmed drag becomes a snap', async () => {
    const sheet = await setup({ type: 'tween', duration: 320 }, true)
    await sheet.beginDrag()
    await sheet.renderDrag(520)
    await sheet.notifyNativeStart()
    await advanceTime(100)
    expect(await sheet.nativeOwnsTransform()).toBe(true)
    await sheet.animateTo(800)
    await advanceTime(96)
    expect(await sheet.nativeOwnsTransform()).toBe(false)
  })

  it('finishes the snap through Motion when the host rejects animation options', async () => {
    const sheet = await setup({ type: 'tween', duration: 320 }, 'reject')
    const arrived = vi.fn()
    await sheet.animateTo(800, arrived)
    expect(await sheet.nativeOwnsTransform()).toBe(false)
    await advanceTime(360)
    expect(await sheet.getPosition()).toBe(800)
    expect(arrived).toHaveBeenCalledTimes(1)
  })

  it('only completes the latest snap after a re-grab and rapid reversals', async () => {
    const sheet = await setup({ type: 'tween', duration: 320 }, true)
    const interrupted = vi.fn()
    const arrived = vi.fn()
    await sheet.animateTo(800, interrupted)
    await sheet.notifyNativeStart()
    await advanceTime(120)
    await sheet.beginDrag()
    await sheet.setPosition(540)
    await sheet.renderDrag(540)
    expect(await sheet.nativeOwnsTransform()).toBe(true)
    await sheet.animateTo(300, interrupted)
    await sheet.notifyNativeStart()
    await advanceTime(48)
    await sheet.animateTo(800, arrived)
    await sheet.notifyNativeStart()
    await advanceTime(280)
    expect(await sheet.nativeOwnsTransform()).toBe(true)
    expect(arrived).not.toHaveBeenCalled()
    await advanceTime(80)
    expect(interrupted).not.toHaveBeenCalled()
    expect(arrived).toHaveBeenCalledTimes(1)
    expect(await sheet.getPosition()).toBe(800)
    expect(await sheet.nativeOwnsTransform()).toBe(false)
  })

  it('returns transform ownership to Motion when the host declines a native settle', async () => {
    const warn = vi.spyOn(console, 'warn')
    const sheet = await setup({ type: 'tween', duration: 320 }, true)
    await sheet.animateTo(800)
    await advanceTime(64)
    const lastPositionBeforeTimeout = await sheet.getPosition()
    await advanceTime(32)
    expect(await sheet.nativeOwnsTransform()).toBe(false)
    const pos = await sheet.getPosition()
    expect(pos).toBeGreaterThan(450)
    expect(pos).toBeLessThan(800)
    const writes = await sheet.nativeWrites()
    expect(writes.slice(-2)).toEqual([
      `translate(0px, ${-lastPositionBeforeTimeout}px)`,
      'cancel',
    ])
    await advanceTime(240)
    expect(await sheet.getPosition()).toBe(800)
    expect(warn).not.toHaveBeenCalled()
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
