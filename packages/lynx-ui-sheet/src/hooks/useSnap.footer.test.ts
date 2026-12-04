// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  runOnBackground,
  runOnMainThread,
  useMainThreadRef,
} from '@lynx-js/react'

import { PresenceState } from '@lynx-js/lynx-ui-presence'
import { act, cleanup, renderHook } from '@lynx-js/react/testing-library'
import type { MainThread } from '@lynx-js/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type {
  SheetCornerRadius,
  SheetPresenceState,
  SheetSnapPoint,
  SheetSurfaceFrame,
} from '../types'
import { useSheetSurface } from './useSheetSurface'
import { useSnap } from './useSnap'
import type { SnappingOptions } from './useSnap'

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

async function advanceTimers(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })
}

async function setup(
  snapPoints: SheetSnapPoint[] = ['fit'],
  onSnapStart?: (index: number, value: number, animated: boolean) => void,
  initialFrame?: SheetSurfaceFrame,
  initialCornerRadius?: SheetCornerRadius,
  callbacks?: {
    onDragStartMT?: () => void
    onPositionChangeMT?: (position: number) => void
    onPresenceChangeMT?: (state: SheetPresenceState) => void
  },
) {
  cleanup()
  const entered = vi.fn()
  const onSnapChange = vi.fn()
  const styles = vi.fn()

  const recordFooterStyle = (style: Record<string, string>) => {
    styles(style)
  }
  const notifySnapStart = onSnapStart ?? (() => undefined)
  const notifyDragStart = callbacks?.onDragStartMT ?? (() => undefined)
  const notifyPositionChange = callbacks?.onPositionChangeMT
    ?? (() => undefined)
  const notifyPresenceChange = callbacks?.onPresenceChangeMT
    ?? (() => undefined)

  const { result } = renderHook(() => {
    const stateMTRef = useMainThreadRef<PresenceState>(PresenceState.Left)
    const footerElMTRef = useMainThreadRef<MainThread.Element | null>(null)
    const sheetElMTRef = useMainThreadRef<MainThread.Element | null>(null)
    const surfaceElMTRef = useMainThreadRef<MainThread.Element | null>(null)

    const handleSnapStartMT = (
      index: number,
      value: number,
      animated: boolean,
    ) => {
      'main thread'
      runOnBackground(notifySnapStart)(index, value, animated)
    }
    const handleDragStartMT = () => {
      'main thread'
      runOnBackground(notifyDragStart)()
    }
    const handlePositionChangeMT = (position: number) => {
      'main thread'
      runOnBackground(notifyPositionChange)(position)
    }
    const handlePresenceChangeMT = (nextState: SheetPresenceState) => {
      'main thread'
      runOnBackground(notifyPresenceChange)(nextState)
    }
    const notifyFooterStyleMT = (style: Record<string, string>) => {
      'main thread'
      runOnBackground(recordFooterStyle)(style)
    }

    const surfaceHandle = useSheetSurface({
      frame: initialFrame,
      cornerRadius: initialCornerRadius,
    })
    const surface =
      initialFrame !== undefined || initialCornerRadius !== undefined
        ? surfaceHandle
        : undefined
    const snap = useSnap({
      snapPoints,
      surface,
      screenHeight: 800,
      screenWidth: 400,
      presenceStateMTRef: stateMTRef,
      onEntered: entered,
      onSnapChange,
      onSnapStartMT: onSnapStart ? handleSnapStartMT : undefined,
      onDragStartMT: callbacks?.onDragStartMT ? handleDragStartMT : undefined,
      onPositionChangeMT: callbacks?.onPositionChangeMT
        ? handlePositionChangeMT
        : undefined,
      onPresenceChangeMT: callbacks?.onPresenceChangeMT
        ? handlePresenceChangeMT
        : undefined,
    })

    const initElementsMT = () => {
      'main thread'
      sheetElMTRef.current = {
        setStyleProperties: () => undefined,
      } as unknown as MainThread.Element
      surfaceElMTRef.current = {
        setStyleProperties: () => undefined,
      } as unknown as MainThread.Element
      footerElMTRef.current = {
        setStyleProperties: (style: Record<string, string>) => {
          notifyFooterStyleMT(style)
        },
      } as unknown as MainThread.Element
      snap.setSheetMTRef(sheetElMTRef.current)
      snap.setSurfaceMTRef(surfaceElMTRef.current)
    }

    const mountFooterMT = (height: number) => {
      'main thread'
      snap.footerContext.setFooterMTRef(footerElMTRef.current)
      snap.footerContext.updateFooterHeightMT(height)
    }

    const unmountFooterMT = () => {
      'main thread'
      snap.footerContext.setFooterMTRef(null)
      snap.footerContext.updateFooterHeightMT(0)
    }

    const setFooterElementMT = () => {
      'main thread'
      snap.footerContext.setFooterMTRef(footerElMTRef.current)
    }

    const clearFooterElementMT = () => {
      'main thread'
      snap.footerContext.setFooterMTRef(null)
    }

    const releaseMotionValueMT = () => {
      'main thread'
      ;(snap.yRef as { current: unknown }).current = null
    }

    const getYMT = () => {
      'main thread'
      return snap.yRef.current.get()
    }

    const setYMT = (value: number) => {
      'main thread'
      snap.yRef.current.set(value)
    }

    const getStateMT = () => {
      'main thread'
      return stateMTRef.current
    }

    const setStateMT = (nextState: PresenceState) => {
      'main thread'
      stateMTRef.current = nextState
    }

    const getSheetSizeMT = () => {
      'main thread'
      return snap.sheetSizeMTRef.current
    }

    return {
      snap,
      initElementsMT,
      mountFooterMT,
      unmountFooterMT,
      setFooterElementMT,
      clearFooterElementMT,
      releaseMotionValueMT,
      getYMT,
      setYMT,
      getStateMT,
      setStateMT,
      getSheetSizeMT,
    }
  })

  const current = result.current!
  await runOnMainThread(current.initElementsMT)()

  return {
    snap: current.snap,
    entered,
    styles,
    onSnapChange,
    getY: () => runOnMainThread(current.getYMT)(),
    setY: (value: number) => runOnMainThread(current.setYMT)(value),
    getState: () => runOnMainThread(current.getStateMT)(),
    setState: (nextState: PresenceState) =>
      runOnMainThread(current.setStateMT)(nextState),
    getSheetSize: () => runOnMainThread(current.getSheetSizeMT)(),
    getResolvedSnapOffsets: () =>
      runOnMainThread(current.snap.getResolvedSnapOffsets)(),
    layoutSheet: (detail: { height: number, width?: number }) =>
      runOnMainThread(current.snap.handleSheetLayoutChangeMT)({ detail }),
    showMT: (opts?: SnappingOptions) =>
      runOnMainThread(current.snap.showMT)(opts),
    closeMT: (opts?: SnappingOptions) =>
      runOnMainThread(current.snap.closeMT)(opts),
    snapToMT: (index: number, opts?: SnappingOptions) =>
      runOnMainThread(current.snap.snapToMT)(index, opts),
    onDragStartMT: () => runOnMainThread(current.snap.onDragStartMT)(),
    canSettleHandoffMT: () =>
      runOnMainThread(current.snap.canSettleHandoffMT)(),
    releaseAtMaxSnapMT: (index: number) =>
      runOnMainThread(current.snap.releaseAtMaxSnapMT)(index),
    mountFooter: (height: number) =>
      runOnMainThread(current.mountFooterMT)(height),
    unmountFooter: () => runOnMainThread(current.unmountFooterMT)(),
    setFooterElement: () => runOnMainThread(current.setFooterElementMT)(),
    clearFooterElement: () => runOnMainThread(current.clearFooterElementMT)(),
    updateFooterHeight: (height: number) =>
      runOnMainThread(current.snap.footerContext.updateFooterHeightMT)(height),
    releaseMotionValue: () => runOnMainThread(current.releaseMotionValueMT)(),
  }
}

describe('Sheet intrinsic and footer fit sizing', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    installFakeAnimationFrames()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('reports a released maximum snap without an onSnapStart subscriber', async () => {
    const { snap, setY, releaseAtMaxSnapMT, onSnapChange } = await setup([
      300,
      800,
    ])
    snap.show({ animate: false })
    await setY(800)
    expect(onSnapChange).not.toHaveBeenCalled()

    await releaseAtMaxSnapMT(1)
    await advanceTimers(1000)
    expect(onSnapChange.mock.calls).toEqual([[1, 800]])
  })

  it('starts fullscreen appearance before reporting the released maximum snap', async () => {
    const onSnapStart = vi.fn()
    const { snap, setY, releaseAtMaxSnapMT, onSnapChange } = await setup(
      [300, 800],
      onSnapStart,
    )
    snap.show({ animate: false })
    await setY(800)
    expect(onSnapStart).not.toHaveBeenCalled()
    expect(onSnapChange).not.toHaveBeenCalled()

    await releaseAtMaxSnapMT(1)
    expect(onSnapStart.mock.calls).toEqual([[1, 800, true]])
    await advanceTimers(1000)
    expect(onSnapChange.mock.calls).toEqual([[1, 800]])
    expect(onSnapStart.mock.invocationCallOrder[0]).toBeLessThan(
      onSnapChange.mock.invocationCallOrder[0],
    )
  })

  it('does not resurrect a closing sheet or override an imperative snap on handoff release', async () => {
    const onSnapStart = vi.fn()
    const {
      snap,
      getState,
      onDragStartMT,
      canSettleHandoffMT,
      releaseAtMaxSnapMT,
      onSnapChange,
    } = await setup([300, 800], onSnapStart)
    snap.show({ animate: false })
    await onDragStartMT()
    await expect(canSettleHandoffMT()).resolves.toBe(true)

    snap.snapTo(0)
    await expect(canSettleHandoffMT()).resolves.toBe(false)
    await advanceTimers(1000)

    await onDragStartMT()
    await expect(canSettleHandoffMT()).resolves.toBe(true)
    snap.close()
    await expect(getState()).resolves.toBe(PresenceState.Leaving)
    await expect(canSettleHandoffMT()).resolves.toBe(false)

    onSnapStart.mockClear()
    onSnapChange.mockClear()
    await releaseAtMaxSnapMT(1)
    await expect(getState()).resolves.toBe(PresenceState.Leaving)
    expect(onSnapStart).not.toHaveBeenCalled()
    await advanceTimers(1000)
    await expect(getState()).resolves.toBe(PresenceState.Left)
    expect(onSnapChange).not.toHaveBeenCalled()
  })

  it('preserves an immediate open while waiting for fit measurement', async () => {
    const { snap, layoutSheet, getY, getState, entered } = await setup()
    snap.show({ animate: false })
    await layoutSheet({ height: 300 })
    await expect(getY()).resolves.toBe(300)
    await expect(getState()).resolves.toBe(PresenceState.Entered)
    expect(entered).toHaveBeenCalledTimes(1)
  })

  it('resizes an open fit panel when intrinsic body content grows and shrinks', async () => {
    const { snap, layoutSheet, getY } = await setup()
    await layoutSheet({ height: 300 })
    snap.show({ animate: false })
    await layoutSheet({ height: 420 })
    await expect(getY()).resolves.toBe(420)
    await layoutSheet({ height: 240 })
    await expect(getY()).resolves.toBe(240)
  })

  it('caps plain fit at the space above the gap without changing a percentage snap', async () => {
    const { layoutSheet, showMT, getResolvedSnapOffsets, getY } = await setup(
      ['fit', '100%'],
      undefined,
      {
        insets: { bottom: 8 },
      },
    )
    await layoutSheet({ height: 930 })
    await showMT({ animate: false })
    await expect(getResolvedSnapOffsets()).resolves.toEqual([792, 800])
    await expect(getY()).resolves.toBe(792)

    await layoutSheet({ height: 360 })
    await expect(getResolvedSnapOffsets()).resolves.toEqual([360, 800])
    await expect(getY()).resolves.toBe(360)
  })

  it('preserves a numeric destination while intrinsic body content changes', async () => {
    const { snap, layoutSheet, snapToMT, getResolvedSnapOffsets, getY } =
      await setup(['fit', 600])
    await layoutSheet({ height: 300 })
    snap.show({ animate: false })
    await snapToMT(1, { animate: false })
    await layoutSheet({ height: 420 })
    await expect(getResolvedSnapOffsets()).resolves.toEqual([420, 600])
    await expect(getY()).resolves.toBe(600)
  })

  it('preserves a dragged position when intrinsic body content changes', async () => {
    const { snap, layoutSheet, setY, getResolvedSnapOffsets, getY } =
      await setup()
    await layoutSheet({ height: 300 })
    snap.show({ animate: false })
    await setY(250)
    await layoutSheet({ height: 420 })
    await expect(getResolvedSnapOffsets()).resolves.toEqual([420])
    await expect(getY()).resolves.toBe(250)
  })

  it('updates an opening fit animation target when intrinsic body content changes', async () => {
    const { layoutSheet, showMT, getY, getState, entered } = await setup()
    await layoutSheet({ height: 300 })
    await showMT()
    await advanceTimers(32)
    await layoutSheet({ height: 420 })
    await advanceTimers(3000)
    await expect(getY()).resolves.toBe(420)
    await expect(getState()).resolves.toBe(PresenceState.Entered)
    expect(entered).toHaveBeenCalledTimes(1)
  })

  it('keeps a closing panel closed when intrinsic body content changes', async () => {
    const { snap, layoutSheet, closeMT, getY, getState } = await setup()
    await layoutSheet({ height: 300 })
    snap.show({ animate: false })
    await closeMT()
    await layoutSheet({ height: 420 })
    await expect(getState()).resolves.toBe(PresenceState.Leaving)
    await advanceTimers(3000)
    await expect(getY()).resolves.toBe(0)
    await expect(getState()).resolves.toBe(PresenceState.Left)
  })

  it.each([true, false])(
    'resolves measurements with footer first: %s',
    async footerFirst => {
      const { layoutSheet, mountFooter, getResolvedSnapOffsets, getSheetSize } =
        await setup()
      if (footerFirst) {
        await mountFooter(96)
      }
      await layoutSheet({ height: 300 })
      if (!footerFirst) {
        await mountFooter(96)
      }
      await expect(getResolvedSnapOffsets()).resolves.toEqual([396])
      await expect(getSheetSize()).resolves.toBe(396)
    },
  )

  it('pins the footer across snaps and follows closing and reversal', async () => {
    const { setY, styles, mountFooter } = await setup([400, 750])
    await mountFooter(96)
    await setY(400)
    expect(styles).toHaveBeenLastCalledWith({ transform: 'translateY(304px)' })
    await setY(750)
    expect(styles).toHaveBeenLastCalledWith({ transform: 'translateY(654px)' })
    await setY(40)
    expect(styles).toHaveBeenLastCalledWith({ transform: 'translateY(0px)' })
    await setY(300)
    expect(styles).toHaveBeenLastCalledWith({ transform: 'translateY(204px)' })
  })

  it.each([undefined, 24])(
    'keeps the footer above the gap at a 100% snap (radius %s)',
    async cornerRadius => {
      const {
        showMT,
        snapToMT,
        getResolvedSnapOffsets,
        styles,
        mountFooter,
      } = await setup(
        [400, '100%'],
        undefined,
        { insets: { bottom: 8 } },
        cornerRadius,
      )
      await mountFooter(96)
      await showMT({ animate: false })
      expect(styles).toHaveBeenLastCalledWith({
        transform: 'translateY(304px)',
      })
      await snapToMT(1, { animate: false })
      await expect(getResolvedSnapOffsets()).resolves.toEqual([400, 800])
      expect(styles).toHaveBeenLastCalledWith({
        transform: 'translateY(696px)',
      })
    },
  )

  it('ignores registration and removal after the native motion value is released', async () => {
    const {
      releaseMotionValue,
      setFooterElement,
      updateFooterHeight,
      clearFooterElement,
    } = await setup([400])
    await releaseMotionValue()
    await expect(setFooterElement()).resolves.toBeUndefined()
    await expect(updateFooterHeight(96)).resolves.toBeUndefined()
    await expect(clearFooterElement()).resolves.toBeUndefined()
  })

  it('does not alter numeric and percentage snap sizes', async () => {
    const { layoutSheet, mountFooter, getResolvedSnapOffsets, getSheetSize } =
      await setup([300, '90%'])
    await layoutSheet({ height: 720 })
    await mountFooter(96)
    await expect(getResolvedSnapOffsets()).resolves.toEqual([300, 720])
    await expect(getSheetSize()).resolves.toBe(720)
  })

  it('updates the entry target when footer measurement arrives after body layout', async () => {
    const { layoutSheet, showMT, getY, getState, entered, mountFooter } =
      await setup()
    await layoutSheet({ height: 300 })
    await showMT()
    await advanceTimers(32)
    await mountFooter(96)
    await advanceTimers(3000)
    await expect(getY()).resolves.toBe(396)
    await expect(getState()).resolves.toBe(PresenceState.Entered)
    expect(entered).toHaveBeenCalledTimes(1)
  })

  it('updates an open fit snap and removes the height on footer unmount', async () => {
    const {
      layoutSheet,
      setState,
      snapToMT,
      getY,
      mountFooter,
      unmountFooter,
    } = await setup()
    await layoutSheet({ height: 300 })
    await setState(PresenceState.Entered)
    await snapToMT(0, { animate: false })
    await mountFooter(96)
    await expect(getY()).resolves.toBe(396)
    await mountFooter(140)
    await expect(getY()).resolves.toBe(440)
    await unmountFooter()
    await expect(getY()).resolves.toBe(300)
  })

  it('preserves an active drag while updating fit geometry', async () => {
    const {
      layoutSheet,
      setState,
      snapToMT,
      setY,
      getY,
      getResolvedSnapOffsets,
      mountFooter,
    } = await setup()
    await layoutSheet({ height: 300 })
    await setState(PresenceState.Entered)
    await snapToMT(0, { animate: false })
    await mountFooter(96)
    await setY(250)
    await mountFooter(140)
    await expect(getResolvedSnapOffsets()).resolves.toEqual([440])
    await expect(getY()).resolves.toBe(250)
  })

  it('allows a footer-only fit sheet', async () => {
    const { layoutSheet, mountFooter, getResolvedSnapOffsets } = await setup()
    await layoutSheet({ height: 0 })
    await mountFooter(96)
    await expect(getResolvedSnapOffsets()).resolves.toEqual([96])
  })

  it('removes the final footer from an otherwise empty fit sheet', async () => {
    const {
      layoutSheet,
      setState,
      snapToMT,
      getY,
      getResolvedSnapOffsets,
      mountFooter,
      unmountFooter,
    } = await setup()
    await layoutSheet({ height: 0 })
    await mountFooter(96)
    await setState(PresenceState.Entered)
    await snapToMT(0, { animate: false })
    await unmountFooter()
    await expect(getResolvedSnapOffsets()).resolves.toEqual([0])
    await expect(getY()).resolves.toBe(0)
  })

  it('does not resurrect a closing sheet when the footer layout changes', async () => {
    const {
      layoutSheet,
      setState,
      snapToMT,
      closeMT,
      getY,
      getState,
      mountFooter,
    } = await setup()
    await layoutSheet({ height: 300 })
    await setState(PresenceState.Entered)
    await snapToMT(0, { animate: false })
    await mountFooter(96)
    await closeMT()
    await mountFooter(140)
    await expect(getState()).resolves.toBe(PresenceState.Leaving)
    await advanceTimers(3000)
    await expect(getY()).resolves.toBe(0)
    await expect(getState()).resolves.toBe(PresenceState.Left)
  })

  it('notifies main-thread onDragStart and onPositionChange listeners', async () => {
    const onDragStartMT = vi.fn()
    const onPositionChangeMT = vi.fn()
    const { showMT, onDragStartMT: startDrag, setY } = await setup(
      [300, 800],
      undefined,
      undefined,
      undefined,
      {
        onDragStartMT,
        onPositionChangeMT,
      },
    )
    await showMT({ animate: false })
    expect(onPositionChangeMT).toHaveBeenLastCalledWith(300)
    await startDrag()
    expect(onDragStartMT).toHaveBeenCalledTimes(1)
    await setY(640)
    expect(onPositionChangeMT).toHaveBeenLastCalledWith(640)
  })

  it('applies bounded fit min and max without capping larger explicit snaps and treats empty fit objects like fit', async () => {
    const { layoutSheet, mountFooter, getResolvedSnapOffsets } = await setup(
      [{ fit: { min: 166, max: '73%' } }, '100%'],
      undefined,
      { insets: { bottom: 8 } },
    )
    await layoutSheet({ height: 60 })
    await mountFooter(40)
    await expect(getResolvedSnapOffsets()).resolves.toEqual([166, 800])

    await layoutSheet({ height: 700 })
    await expect(getResolvedSnapOffsets()).resolves.toEqual([584, 800])

    const emptyBounds = await setup([{ fit: {} }])
    await emptyBounds.layoutSheet({ height: 240 })
    await expect(emptyBounds.getResolvedSnapOffsets()).resolves.toEqual([240])
    expect(emptyBounds.snap.fitMaxSize).toBeUndefined()
  })

  it('notifies main-thread onPresenceChange across open, close, and drag resurrection', async () => {
    const events: string[] = []
    const { showMT, closeMT, onDragStartMT } = await setup(
      [300, 600],
      undefined,
      undefined,
      undefined,
      {
        onPresenceChangeMT: state => events.push(`presence:${state}`),
        onDragStartMT: () => events.push('dragStart'),
      },
    )
    await showMT({ animate: false })
    expect(events).toEqual(['presence:entering', 'presence:entered'])

    events.length = 0
    await closeMT()
    expect(events).toEqual(['presence:exiting'])

    // Dragging during close emits presence:entering before onDragStart.
    events.length = 0
    await onDragStartMT()
    expect(events).toEqual(['presence:entering', 'dragStart'])

    events.length = 0
    await closeMT({ animate: false })
    expect(events).toEqual(['presence:exiting', 'presence:exited'])
  })
})
