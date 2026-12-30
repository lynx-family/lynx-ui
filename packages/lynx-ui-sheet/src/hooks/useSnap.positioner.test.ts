// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  runOnBackground,
  runOnMainThread,
  useMainThreadRef,
} from '@lynx-js/react'

import { PresenceState } from '@lynx-js/lynx-ui-presence'
import type { MotionValue } from '@lynx-js/motion/mini'
import { act, cleanup, renderHook } from '@lynx-js/react/testing-library'
import type { MainThread } from '@lynx-js/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { SheetLayoutRect, SheetPositionerDimensions } from '../context'
import type {
  SheetCornerRadius,
  SheetSide,
  SheetSnapPoint,
  SheetSurfaceFrame,
  SheetViewportInsets,
} from '../types'
import { useSheetBodyInsets } from './useSheetBodyInsets'
import { useSheetSurface } from './useSheetSurface'
import { useSnap } from './useSnap'
import type { SnappingOptions } from './useSnap'
import { resolveSurfaceHorizontalFrame } from '../utils/surfaceFrame'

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

interface PositionerHarnessProps {
  positioner: SheetPositionerDimensions | null
  openingFrame: SheetSurfaceFrame | undefined
  nextSnapPoints: SheetSnapPoint[]
  nextScreenHeight: number
}

function setup(
  side: SheetSide = 'bottom',
  snapPoints: SheetSnapPoint[] = ['50%', '85%'],
  initialFrame?: SheetSurfaceFrame,
  initialCornerRadius?: SheetCornerRadius,
) {
  const entered = vi.fn()
  const snapStarted = vi.fn()
  const changed = vi.fn()
  const initialHorizontal =
    side === 'left' || side === 'right' || side === 'start' || side === 'end'
      ? null
      : resolveSurfaceHorizontalFrame(initialFrame, 400, true)
  const movingStyle: Record<string, string> = initialHorizontal
    ? {
      transform: `translate(${initialHorizontal.left}px, 0px)`,
      width: `${initialHorizontal.width}px`,
    }
    : {}
  const surfaceStyle: Record<string, string> = {}
  const viewportStyle: Record<string, string> = {}
  const clipStyle: Record<string, string> = {}

  const writeSlot = vi.fn()
  const writeBody = vi.fn()
  const writeClip = vi.fn((style: Record<string, string>) => {
    Object.assign(clipStyle, style)
  })
  const writeFooter = vi.fn()

  const recordMovingStyle = (style: Record<string, string>) => {
    Object.assign(movingStyle, style)
  }
  const recordSurfaceStyle = (style: Record<string, string>) => {
    Object.assign(surfaceStyle, style)
  }
  const recordViewportStyle = (style: Record<string, string>) => {
    Object.assign(viewportStyle, style)
  }
  const recordSlotStyle = (style: Record<string, string>) => {
    writeSlot(style)
  }
  const recordBodyStyle = (style: Record<string, string>) => {
    writeBody(style)
  }
  const recordClipStyle = (style: Record<string, string>) => {
    writeClip(style)
  }
  const recordFooterStyle = (style: Record<string, string>) => {
    writeFooter(style)
  }
  const notifySnapStart = (index: number, value: number, animated: boolean) => {
    snapStarted(index, value, animated)
  }

  function usePositionerHarness(props: PositionerHarnessProps) {
    const presenceMTRef = useMainThreadRef<PresenceState>(PresenceState.Left)
    const surfaceElMTRef = useMainThreadRef<MainThread.Element | null>(null)
    const movingElMTRef = useMainThreadRef<MainThread.Element | null>(null)
    const viewportElMTRef = useMainThreadRef<MainThread.Element | null>(null)
    const slotElMTRef = useMainThreadRef<MainThread.Element | null>(null)
    const bodyElMTRef = useMainThreadRef<MainThread.Element | null>(null)
    const clipElMTRef = useMainThreadRef<MainThread.Element | null>(null)
    const footerElMTRef = useMainThreadRef<MainThread.Element | null>(null)

    const notifySurfaceStyleMT = (style: Record<string, string>) => {
      'main thread'
      runOnBackground(recordSurfaceStyle)(style)
    }
    const notifyMovingStyleMT = (style: Record<string, string>) => {
      'main thread'
      runOnBackground(recordMovingStyle)(style)
    }
    const notifyViewportStyleMT = (style: Record<string, string>) => {
      'main thread'
      runOnBackground(recordViewportStyle)(style)
    }
    const notifySlotStyleMT = (style: Record<string, string>) => {
      'main thread'
      runOnBackground(recordSlotStyle)(style)
    }
    const notifyBodyStyleMT = (style: Record<string, string>) => {
      'main thread'
      runOnBackground(recordBodyStyle)(style)
    }
    const notifyClipStyleMT = (style: Record<string, string>) => {
      'main thread'
      runOnBackground(recordClipStyle)(style)
    }
    const notifyFooterStyleMT = (style: Record<string, string>) => {
      'main thread'
      runOnBackground(recordFooterStyle)(style)
    }
    const handleSnapStartMT = (
      index: number,
      value: number,
      animated: boolean,
    ) => {
      'main thread'
      runOnBackground(notifySnapStart)(index, value, animated)
    }

    const surfaceHandle = useSheetSurface({
      frame: props.openingFrame,
      cornerRadius: initialCornerRadius,
    })
    const snap = useSnap({
      snapPoints: props.nextSnapPoints,
      surface: surfaceHandle,
      side,
      enableRTL: true,
      screenHeight: props.nextScreenHeight,
      screenWidth: 400,
      positioner: props.positioner,
      presenceStateMTRef: presenceMTRef,
      onEntered: entered,
      onSnapStartMT: handleSnapStartMT,
      onSnapChange: changed,
    })
    const bodyInsets = useSheetBodyInsets({
      resolvedSide: snap.bodyContext.resolvedSide,
      enableRTL: snap.bodyContext.enableRTL,
      screenWidth: snap.bodyContext.viewportWidth,
      screenHeight: snap.bodyContext.viewportHeight,
      maxSnapSize: snap.bodyContext.maxSnapSize,
      hasFitSnapPoint: snap.bodyContext.hasFitSnapPoint,
      fitMinSize: snap.bodyContext.fitMinSize,
      fitMaxSize: snap.bodyContext.fitMaxSize,
      hubMTRef: snap.bodyContext.hubMTRef,
    })

    const initAndAttachRefsMT = () => {
      'main thread'
      surfaceElMTRef.current ??= {
        setStyleProperties: (style: Record<string, string>) => {
          notifySurfaceStyleMT(style)
        },
      } as unknown as MainThread.Element
      movingElMTRef.current ??= {
        setStyleProperties: (style: Record<string, string>) => {
          notifyMovingStyleMT(style)
        },
      } as unknown as MainThread.Element
      viewportElMTRef.current ??= {
        setStyleProperties: (style: Record<string, string>) => {
          notifyViewportStyleMT(style)
        },
      } as unknown as MainThread.Element
      slotElMTRef.current ??= {
        setStyleProperties: (style: Record<string, string>) => {
          notifySlotStyleMT(style)
        },
      } as unknown as MainThread.Element
      bodyElMTRef.current ??= {
        setStyleProperties: (style: Record<string, string>) => {
          notifyBodyStyleMT(style)
        },
      } as unknown as MainThread.Element
      clipElMTRef.current ??= {
        setStyleProperties: (style: Record<string, string>) => {
          notifyClipStyleMT(style)
        },
      } as unknown as MainThread.Element
      footerElMTRef.current ??= {
        setStyleProperties: (style: Record<string, string>) => {
          notifyFooterStyleMT(style)
        },
      } as unknown as MainThread.Element

      snap.setSurfaceMTRef(surfaceElMTRef.current)
      snap.setSheetMTRef(movingElMTRef.current)
      snap.setViewportMTRef(viewportElMTRef.current)
    }

    const setFrameMT = (
      frame: SheetSurfaceFrame,
      opts?: { animating?: boolean },
    ) => {
      'main thread'
      surfaceHandle.controllerRef.current?.setFrame(frame, opts)
    }

    const setCornerRadiusMT = (radius: SheetCornerRadius | undefined) => {
      'main thread'
      surfaceHandle.controllerRef.current?.setCornerRadius(radius)
    }

    const getYMT = () => {
      'main thread'
      return snap.yRef.current.get()
    }

    const setYMT = (value: number) => {
      'main thread'
      snap.yRef.current.set(value)
    }

    const getPresenceMT = () => {
      'main thread'
      return presenceMTRef.current
    }

    const attachBodySlotMT = () => {
      'main thread'
      bodyInsets.setBodySlotMTRef(slotElMTRef.current)
    }

    const attachBodyMT = (insets: SheetViewportInsets | undefined) => {
      'main thread'
      bodyInsets.setBodyMTRef(bodyElMTRef.current, insets)
    }

    const detachBodyMT = (insets: SheetViewportInsets | undefined) => {
      'main thread'
      bodyInsets.setBodyMTRef(null, insets)
    }

    const attachBodyClipMT = () => {
      'main thread'
      bodyInsets.setBodyClipMTRef(clipElMTRef.current)
    }

    const attachFooterMT = () => {
      'main thread'
      snap.footerContext.setFooterMTRef(footerElMTRef.current)
    }

    return {
      snap,
      bodyInsets,
      initAndAttachRefsMT,
      setFrameMT,
      setCornerRadiusMT,
      getYMT,
      setYMT,
      getPresenceMT,
      attachBodySlotMT,
      attachBodyMT,
      detachBodyMT,
      attachBodyClipMT,
      attachFooterMT,
    }
  }

  let hookControl:
    | ReturnType<
      typeof renderHook<
        ReturnType<typeof usePositionerHarness>,
        PositionerHarnessProps
      >
    >
    | null = null

  async function renderSheet(
    positioner: SheetPositionerDimensions | null,
    _effects = true,
    openingFrame = initialFrame,
    nextSnapPoints = snapPoints,
    nextScreenHeight = 800,
  ) {
    const props: PositionerHarnessProps = {
      positioner,
      openingFrame,
      nextSnapPoints,
      nextScreenHeight,
    }
    if (hookControl) {
      hookControl.rerender(props)
    } else {
      cleanup()
      hookControl = renderHook(usePositionerHarness, { initialProps: props })
    }
    const current = hookControl.result.current
    await runOnMainThread(current.initAndAttachRefsMT)()

    return {
      yRef: current.snap.yRef,
      screenWidth: current.snap.screenWidth,
      screenHeight: current.snap.screenHeight,
      viewportSize: current.snap.viewportSize,
      fitMaxSize: current.snap.fitMaxSize,
      getY: () => runOnMainThread(current.getYMT)(),
      setY: (value: number) => runOnMainThread(current.setYMT)(value),
      getPresence: () => runOnMainThread(current.getPresenceMT)(),
      getResolvedSnapOffsets: () =>
        runOnMainThread(current.snap.getResolvedSnapOffsets)(),
      showMT: (opts?: SnappingOptions) =>
        runOnMainThread(current.snap.showMT)(opts),
      closeMT: (opts?: SnappingOptions) =>
        runOnMainThread(current.snap.closeMT)(opts),
      snapToMT: (index: number, opts?: SnappingOptions) =>
        runOnMainThread(current.snap.snapToMT)(index, opts),
      collapseMT: (opts?: SnappingOptions) =>
        runOnMainThread(current.snap.collapseMT)(opts),
      onDragStartMT: () => runOnMainThread(current.snap.onDragStartMT)(),
      onDragEndSnapMT: (index: number) =>
        runOnMainThread(current.snap.onDragEndSnapMT)(index),
      interruptAnimationMT: () =>
        runOnMainThread(current.snap.interruptAnimationMT)(),
      resumeAnimationMT: () =>
        runOnMainThread(current.snap.resumeAnimationMT)(),
      handleSheetLayoutChangeMT: (event: {
        detail?: Partial<SheetLayoutRect>
        params?: Partial<SheetLayoutRect>
      }) => runOnMainThread(current.snap.handleSheetLayoutChangeMT)(event),
      setFrameMT: (
        frame: SheetSurfaceFrame,
        opts?: { animating?: boolean },
      ) => runOnMainThread(current.setFrameMT)(frame, opts),
      setCornerRadiusMT: (radius: SheetCornerRadius | undefined) =>
        runOnMainThread(current.setCornerRadiusMT)(radius),
      attachBodySlot: () => runOnMainThread(current.attachBodySlotMT)(),
      attachBody: (insets?: SheetViewportInsets) =>
        runOnMainThread(current.attachBodyMT)(insets),
      detachBody: (insets?: SheetViewportInsets) =>
        runOnMainThread(current.detachBodyMT)(insets),
      attachBodyClip: () => runOnMainThread(current.attachBodyClipMT)(),
      measureBodyMT: (rect: Partial<SheetLayoutRect>) =>
        runOnMainThread(current.bodyInsets.measureBodyMT)(rect),
      measureIntrinsicBodyMT: (rect: Partial<SheetLayoutRect>) =>
        runOnMainThread(current.bodyInsets.measureIntrinsicBodyMT)(rect),
      attachFooter: () => runOnMainThread(current.attachFooterMT)(),
      updateFooterHeightMT: (height: number) =>
        runOnMainThread(current.snap.footerContext.updateFooterHeightMT)(
          height,
        ),
    }
  }

  return {
    render: renderSheet,
    getPresence: async () => {
      if (!hookControl) return PresenceState.Left
      return runOnMainThread(hookControl.result.current.getPresenceMT)()
    },
    entered,
    snapStarted,
    changed,
    movingStyle,
    surfaceStyle,
    viewportStyle,
    clipStyle,
    writeSlot,
    writeBody,
    writeClip,
    writeFooter,
  }
}

describe('Sheet local viewport calculations and resizing', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    installFakeAnimationFrames()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('resets a mounted surface before an immediate reopen at the latest frame', async () => {
    const { render: renderSheet, movingStyle, surfaceStyle } = setup(
      'bottom',
      ['50%'],
      { insets: { left: 30, right: 30 } },
      24,
    )
    const viewport = { width: 400, height: 800 }
    const snap = await renderSheet(viewport)
    await snap.showMT({ animate: false })
    expect(movingStyle.width).toBe('340px')
    await snap.setFrameMT({ insets: { left: 0, right: 0 } })
    await snap.setCornerRadiusMT(0)

    const sameBase = await renderSheet(viewport, true, {
      insets: { left: 30, right: 30 },
    })
    expect(movingStyle.width).toBe('400px')
    expect(surfaceStyle['border-top-left-radius']).toBe('0px')
    const rerendered = await renderSheet(viewport, true, {
      insets: { left: 40, right: 40 },
    })
    await rerendered.closeMT({ animate: false })
    await rerendered.showMT({ animate: false })
    expect(sameBase).toBeDefined()
    expect(movingStyle.width).toBe('320px')
    expect(surfaceStyle['border-top-left-radius']).toBe('24px')
  })

  it('resets to updated initialFrame on Leaving reopen while preserving live geometry on drag resurrection', async () => {
    const viewport = { width: 400, height: 800 }
    const first = setup(
      'bottom',
      ['50%'],
      { insets: { left: 30, right: 30 } },
      24,
    )
    const snap = await first.render(viewport)
    await snap.showMT({ animate: false })
    await snap.setFrameMT({ insets: { left: 0, right: 0 } })
    await snap.setCornerRadiusMT(0)
    const rerendered = await first.render(viewport, true, {
      insets: { left: 40, right: 40 },
    })
    await rerendered.closeMT()
    await expect(first.getPresence()).resolves.toBe(PresenceState.Leaving)
    await rerendered.showMT({ animate: false })
    expect(first.movingStyle.width).toBe('320px')
    expect(first.surfaceStyle['border-top-left-radius']).toBe('24px')

    // Drag resurrection during Leaving preserves the live geometry under the finger.
    const second = setup(
      'bottom',
      ['50%'],
      { insets: { left: 30, right: 30 } },
      24,
    )
    const dragSnap = await second.render(viewport)
    await dragSnap.showMT({ animate: false })
    await dragSnap.setFrameMT({ insets: { left: 0, right: 0 } })
    await dragSnap.setCornerRadiusMT(0)
    await dragSnap.closeMT()
    await expect(second.getPresence()).resolves.toBe(PresenceState.Leaving)
    await dragSnap.onDragStartMT()
    expect(second.movingStyle.width).toBe('400px')
    expect(second.surfaceStyle['border-top-left-radius']).toBe('0px')
  })

  it('subtracts positioner pre-measure insets from fallback screen dimensions on Frame 0', async () => {
    const { render: renderSheet } = setup('bottom', ['50%'])
    const preMeasure = await renderSheet({ insetX: 60, insetY: 100 }, false)
    expect(preMeasure.screenWidth).toBe(340)
    expect(preMeasure.screenHeight).toBe(700)
    await preMeasure.showMT({ animate: false })
    await expect(preMeasure.getY()).resolves.toBe(350)
  })

  it('keeps native drag updates across a same-node ref rebind and releases a detached mover', async () => {
    SystemInfo.platform = 'iOS'
    SystemInfo.engineVersion = '4.6'
    const { result } = renderHook(() => {
      const snap = useSnap({
        iosUIKitMotion: true,
        snapPoints: [400, 600],
        screenHeight: 800,
        screenWidth: 400,
      })
      const calls = useMainThreadRef<string[]>([])
      function attachMT() {
        'main thread'
        snap.setSheetMTRef({
          element: 42,
          setStyleProperties: () => undefined,
          animate: () => {
            calls.current.push('animate')
            return {
              cancel: () => {
                calls.current.push('cancel')
              },
            }
          },
        } as unknown as MainThread.Element)
      }
      return {
        dragMT: () => {
          'main thread'
          snap.setSurfaceMTRef(
            {
              setStyleProperties: () => undefined,
            } as unknown as MainThread.Element,
          )
          attachMT()
          snap.showMT({ animate: false })
          snap.onDragStartMT()
          snap.yRef.current.set(420)
          snap.onNativeAnimationStartMT?.({
            params: { animation_name: 'sheet-translation' },
          } as MainThread.AnimationEvent)
          snap.setSheetMTRef(null)
          attachMT()
          snap.yRef.current.set(460)
        },
        detachMT: () => {
          'main thread'
          snap.setSheetMTRef(null)
        },
        readMT: () => {
          'main thread'
          return calls.current.slice()
        },
      }
    })
    await runOnMainThread(result.current.dragMT)()
    await advanceTimers(96)
    expect(await runOnMainThread(result.current.readMT)()).toEqual([
      'animate',
      'animate',
    ])
    await runOnMainThread(result.current.detachMT)()
    await advanceTimers(16)
    expect(await runOnMainThread(result.current.readMT)()).toEqual([
      'animate',
      'animate',
      'cancel',
    ])
  })

  it('uses standard timings without element.animate and honors explicit transitions', async () => {
    SystemInfo.platform = 'iOS'
    SystemInfo.engineVersion = '4.6'
    const sample = async (iosUIKitMotion: boolean, explicit: boolean) => {
      const transition = explicit
        ? { type: 'tween' as const, duration: 160 }
        : undefined
      const { result, unmount } = renderHook(() => {
        const snap = useSnap({
          iosUIKitMotion,
          snapPoints: [400, 600],
          screenHeight: 800,
          screenWidth: 400,
          enterAnimation: transition,
          snapAnimation: transition,
          exitAnimation: transition,
        })
        return {
          snap,
          attachMT: () => {
            'main thread'
            const element = {
              setStyleProperties: () => undefined,
            } as unknown as MainThread.Element
            snap.setSurfaceMTRef(element)
            snap.setSheetMTRef(element)
          },
          positionMT: () => {
            'main thread'
            return snap.yRef.current.get()
          },
        }
      })
      await runOnMainThread(result.current.attachMT)()
      const positions: number[] = []
      const record = async () => {
        await advanceTimers(80)
        positions.push(await runOnMainThread(result.current.positionMT)())
        await advanceTimers(3000)
      }
      await runOnMainThread(result.current.snap.showMT)()
      await record()
      await runOnMainThread(result.current.snap.snapToMT)(1)
      await record()
      await runOnMainThread(result.current.snap.closeMT)()
      await record()
      unmount()
      return positions
    }
    const standard = await sample(false, false)
    const overridden = await sample(false, true)
    expect(overridden).not.toEqual(standard)
    expect(await sample(true, false)).toEqual(standard)
    expect(await sample(true, true)).toEqual(overridden)
  })

  it('retires native motion before replacing the moving element', async () => {
    SystemInfo.platform = 'iOS'
    SystemInfo.engineVersion = '4.6'
    const { result } = renderHook(() => {
      const snap = useSnap({
        iosUIKitMotion: true,
        side: 'bottom',
        snapPoints: [400, 600],
        initialOpen: true,
        screenHeight: 800,
        screenWidth: 400,
      })
      const cancellations = useMainThreadRef(0)
      function attachMT() {
        'main thread'
        snap.setSurfaceMTRef({
          setStyleProperties: () => undefined,
        } as unknown as MainThread.Element)
        snap.setSheetMTRef({
          setStyleProperties: () => undefined,
          animate: () => ({
            cancel: () => {
              cancellations.current++
            },
          }),
        } as unknown as MainThread.Element)
        return cancellations.current
      }
      return { attachMT, snap }
    })
    const attach = runOnMainThread(result.current.attachMT)
    expect(await attach()).toBe(0)
    await runOnMainThread(result.current.snap.snapToMT)(1)
    await advanceTimers(16)
    expect(await attach()).toBe(1)
    await advanceTimers(400)
    expect(await attach()).toBe(1)
  })

  it('drives surface transform and sheetProgress on MTS before BTS useEffect runs', async () => {
    cleanup()
    const movingStyle: Record<string, string> = {}
    const recordMoving = (style: Record<string, string>) => {
      Object.assign(movingStyle, style)
    }

    const { result } = renderHook(() => {
      const sheetProgress = useMainThreadRef<MotionValue<number>>(
        null as unknown as MotionValue<number>,
      )
      const notifyMovingMT = (style: Record<string, string>) => {
        'main thread'
        runOnBackground(recordMoving)(style)
      }
      const snap = useSnap({
        snapPoints: [400],
        initialOpen: true,
        screenHeight: 800,
        screenWidth: 400,
        sheetProgress,
      })
      const attachRefsMT = () => {
        'main thread'
        snap.setSurfaceMTRef({
          setStyleProperties: () => undefined,
        } as unknown as MainThread.Element)
        snap.setSheetMTRef({
          setStyleProperties: (style: Record<string, string>) => {
            notifyMovingMT(style)
          },
        } as unknown as MainThread.Element)
      }
      const getProgressMT = () => {
        'main thread'
        return sheetProgress.current?.get() ?? 0
      }
      return { attachRefsMT, getProgressMT }
    })

    await runOnMainThread(result.current.attachRefsMT)()
    await advanceTimers(16)
    expect(movingStyle.transform).toBeDefined()
    expect(movingStyle.transform).not.toBe('translate(0px, 0px)')
    await expect(
      runOnMainThread(result.current.getProgressMT)(),
    ).resolves.toBeGreaterThan(0)
  })

  it('defers first-screen Lepus auto-open until BTS hydration commit so background callbacks retain valid execId', async () => {
    cleanup()
    const movingStyle: Record<string, string> = {}
    const recordMoving = (style: Record<string, string>) => {
      Object.assign(movingStyle, style)
    }
    const firstScreenOnEntered = vi.fn()
    const hydratedOnEntered = vi.fn()
    const env = getTestingEnv()
    const runtimeGlobals = globalThis as typeof globalThis & {
      __LEPUS__?: boolean
      __BACKGROUND__?: boolean
    }
    const bgGlobals = env.backgroundThread.globalThis as typeof globalThis & {
      __LEPUS__?: boolean
      __BACKGROUND__?: boolean
    }

    function useLepusHydrationHarness(props: {
      isFirstScreenLepus: boolean
      onEntered: () => void
    }) {
      const notifyMovingMT = (style: Record<string, string>) => {
        'main thread'
        runOnBackground(recordMoving)(style)
      }
      const prevGlobalDesc = Object.getOwnPropertyDescriptor(
        runtimeGlobals,
        '__LEPUS__',
      )
      const prevBgDesc = Object.getOwnPropertyDescriptor(
        bgGlobals,
        '__LEPUS__',
      )
      if (props.isFirstScreenLepus) {
        const lepusDescriptor: PropertyDescriptor = {
          configurable: true,
          get() {
            const isRunOnMainThread =
              new Error('stack').stack?.includes('runOnMainThread') ?? false
            return !isRunOnMainThread
          },
        }
        Object.defineProperty(runtimeGlobals, '__LEPUS__', lepusDescriptor)
        Object.defineProperty(bgGlobals, '__LEPUS__', lepusDescriptor)
      }
      let snap: ReturnType<typeof useSnap>
      try {
        // rslint-disable-next-line react-hooks/rules-of-hooks -- Unconditional hook call wrapped in try/finally to scope first-screen Lepus globals.
        snap = useSnap({
          snapPoints: [400],
          initialOpen: true,
          screenHeight: 800,
          screenWidth: 400,
          onEntered: props.onEntered,
        })
      } finally {
        if (props.isFirstScreenLepus) {
          if (prevGlobalDesc) {
            Object.defineProperty(runtimeGlobals, '__LEPUS__', prevGlobalDesc)
          } else {
            Reflect.deleteProperty(runtimeGlobals, '__LEPUS__')
          }
          if (prevBgDesc) {
            Object.defineProperty(bgGlobals, '__LEPUS__', prevBgDesc)
          } else {
            Reflect.deleteProperty(bgGlobals, '__LEPUS__')
          }
        }
      }
      const attachRefsMT = () => {
        'main thread'
        snap.setSurfaceMTRef({
          setStyleProperties: () => undefined,
        } as unknown as MainThread.Element)
        snap.setSheetMTRef({
          setStyleProperties: (style: Record<string, string>) => {
            notifyMovingMT(style)
          },
        } as unknown as MainThread.Element)
      }
      const getYMT = () => {
        'main thread'
        return snap.yRef.current.get()
      }
      return { attachRefsMT, getYMT }
    }

    // 1. First-screen Lepus render (__LEPUS__ = true): surface refs attach on MTS,
    //    but auto-open must NOT capture untracked first-screen background handles.
    const { result, rerender } = renderHook(useLepusHydrationHarness, {
      initialProps: {
        isFirstScreenLepus: true,
        onEntered: firstScreenOnEntered,
      },
    })

    await runOnMainThread(result.current.attachRefsMT)()
    await advanceTimers(100)
    await expect(
      runOnMainThread(result.current.getYMT)(),
    ).resolves.toBe(0)
    expect(firstScreenOnEntered).not.toHaveBeenCalled()

    // 2. BTS Hydration render (__LEPUS__ = false): queues runOnMainThread(markBtsReadyMT)
    //    inside the hydration commit, starting the spring with hydrated callbacks.
    rerender({
      isFirstScreenLepus: false,
      onEntered: hydratedOnEntered,
    })
    await advanceTimers(3000)
    await expect(
      runOnMainThread(result.current.getYMT)(),
    ).resolves.toBe(400)
    expect(firstScreenOnEntered).not.toHaveBeenCalled()
    expect(hydratedOnEntered).toHaveBeenCalledTimes(1)
  })

  it('recomputes Pass-1 fit snap immediately when SheetFooter measures after intrinsic body without double-counting bottom safe area', async () => {
    const { render: renderSheet } = setup('bottom', ['fit'])
    const snap = await renderSheet({ width: 400, height: 800 })
    await snap.attachBodySlot()
    await snap.attachBodyClip()
    await snap.attachBody({ bottom: 34 })

    // Pass #1 before footer measures: reserves 34px bottom safe area -> 200 + 34 = 234px.
    await snap.handleSheetLayoutChangeMT({ detail: { width: 400, height: 0 } })
    await snap.measureBodyMT({ left: 0, top: 0, width: 400, height: 0 })
    await snap.measureIntrinsicBodyMT({ width: 400, height: 200 })
    await expect(snap.getResolvedSnapOffsets()).resolves.toEqual([234])

    // Footer (60px > 34px) measures in the same Pass #1 while outerMain is still 0:
    // edgeReserve drops to 0 so body slot shrinks to 200 and total snap is 200 + 60 = 260 (not 294).
    await snap.attachFooter()
    await snap.updateFooterHeightMT(60)
    await expect(snap.getResolvedSnapOffsets()).resolves.toEqual([260])
  })

  it('supports px string bounds inside SheetFitBounds', async () => {
    const { render: renderSheet } = setup('bottom', [
      { fit: { min: '166px', max: '73%' } },
    ])
    const snap = await renderSheet({ width: 400, height: 1000 })
    await snap.showMT({ animate: false })
    await snap.handleSheetLayoutChangeMT({ detail: { width: 400, height: 80 } })
    await expect(snap.getResolvedSnapOffsets()).resolves.toEqual([166])

    await snap.handleSheetLayoutChangeMT({
      detail: { width: 400, height: 900 },
    })
    await expect(snap.getResolvedSnapOffsets()).resolves.toEqual([730])
  })

  it.each(['top', 'bottom', 'left', 'right', 'start', 'end'] as const)(
    'opens %s from local dimensions without a layout event or effect',
    async side => {
      const { render: renderSheet, entered } = setup(side)
      const snap = await renderSheet({ width: 300, height: 480 }, false)
      await snap.showMT()
      await advanceTimers(16)
      await expect(snap.getY()).resolves.toBeGreaterThan(0)
      await advanceTimers(3000)
      await expect(snap.getY()).resolves.toBe(
        side === 'top' || side === 'bottom' ? 240 : 150,
      )
      expect(entered).toHaveBeenCalledTimes(1)
    },
  )

  it('keeps legacy percentage opening independent of layout and local effects', async () => {
    const { render: renderSheet } = setup()
    const snap = await renderSheet(null, false)
    await snap.showMT({ animate: false })
    await expect(snap.getY()).resolves.toBe(400)
    expect(snap.viewportSize).toBe(800)
  })

  it('retains the selected index and immediately resizes an idle percentage snap', async () => {
    const {
      render: renderSheet,
      changed,
      viewportStyle,
      surfaceStyle,
    } = setup()
    const snap = await renderSheet({ width: 300, height: 480 })
    await snap.showMT({ animate: false })
    await snap.snapToMT(1, { animate: false })
    const resized = await renderSheet({ width: 220, height: 320 })
    expect(resized.yRef).toBe(snap.yRef)
    await expect(resized.getY()).resolves.toBe(272)
    await expect(resized.getResolvedSnapOffsets()).resolves.toEqual([160, 272])
    expect(viewportStyle.height).toBe('272px')
    expect(surfaceStyle.height).toBe('480px')
    expect(changed).toHaveBeenCalledTimes(1)
  })

  it('retargets an opening animation from its current position', async () => {
    const { render: renderSheet, entered, snapStarted } = setup()
    const snap = await renderSheet({ width: 300, height: 480 })
    await snap.showMT()
    await advanceTimers(32)
    const position = await snap.getY()
    const resized = await renderSheet({ width: 220, height: 320 })
    await expect(resized.getY()).resolves.toBe(position)
    await advanceTimers(3000)
    await expect(resized.getY()).resolves.toBe(160)
    expect(entered).toHaveBeenCalledTimes(1)
    expect(snapStarted).not.toHaveBeenCalled()
  })

  it('retargets the requested snap rather than the last completed snap', async () => {
    const { render: renderSheet, snapStarted, changed } = setup()
    const snap = await renderSheet({ width: 300, height: 480 })
    await snap.showMT({ animate: false })
    await snap.snapToMT(1)
    await advanceTimers(32)
    const resized = await renderSheet({ width: 220, height: 320 })
    await advanceTimers(3000)
    await expect(resized.getY()).resolves.toBe(272)
    expect(snapStarted).toHaveBeenCalledTimes(1)
    expect(changed).toHaveBeenLastCalledWith(1, 272)
  })

  it('keeps a scroll-interrupted snap frozen and resumes toward the new target', async () => {
    const { render: renderSheet } = setup()
    const snap = await renderSheet({ width: 300, height: 480 })
    await snap.showMT({ animate: false })
    await snap.snapToMT(1)
    await advanceTimers(32)
    await snap.interruptAnimationMT()
    const position = await snap.getY()
    const resized = await renderSheet({ width: 220, height: 320 })
    await advanceTimers(500)
    await expect(resized.getY()).resolves.toBe(position)
    await resized.resumeAnimationMT()
    await advanceTimers(3000)
    await expect(resized.getY()).resolves.toBe(272)
  })

  it('preserves a drag while replacing its snap boundaries', async () => {
    const { render: renderSheet } = setup()
    const snap = await renderSheet({ width: 300, height: 480 })
    await snap.showMT({ animate: false })
    await snap.onDragStartMT()
    await snap.setY(200)
    const resized = await renderSheet({ width: 220, height: 320 })
    await expect(resized.getY()).resolves.toBe(200)
    await expect(resized.getResolvedSnapOffsets()).resolves.toEqual([160, 272])
    await resized.onDragEndSnapMT(0)
    await advanceTimers(3000)
    await expect(resized.getY()).resolves.toBe(160)
  })

  it('does not reopen a closing sheet on resize', async () => {
    const { render: renderSheet, getPresence, entered } = setup()
    const snap = await renderSheet({ width: 300, height: 480 })
    await snap.showMT({ animate: false })
    await snap.closeMT()
    const resized = await renderSheet({ width: 220, height: 320 })
    await expect(getPresence()).resolves.toBe(PresenceState.Leaving)
    await advanceTimers(3000)
    await expect(resized.getY()).resolves.toBe(0)
    await expect(getPresence()).resolves.toBe(PresenceState.Left)
    expect(entered).toHaveBeenCalledTimes(1)
  })

  it('remeasures fit content while percentages use the resized local basis', async () => {
    const { render: renderSheet } = setup('bottom', ['fit', '85%'])
    const snap = await renderSheet({ width: 300, height: 480 })
    await snap.handleSheetLayoutChangeMT({ detail: { height: 180 } })
    await snap.showMT({ animate: false })
    const resized = await renderSheet({ width: 220, height: 320 })
    await resized.handleSheetLayoutChangeMT({ detail: { height: 230 } })
    await expect(resized.getResolvedSnapOffsets()).resolves.toEqual([230, 272])
    await expect(resized.getY()).resolves.toBe(230)
  })

  it('opens fit only after the parent reserves the inset-width content height', async () => {
    const {
      render: renderSheet,
      entered,
      writeSlot,
      writeBody,
      writeClip,
    } = setup('bottom', ['fit', '100%'])
    const snap = await renderSheet({ width: 320, height: 400 })
    const insets = { top: 40, right: 60 }
    await snap.attachBodySlot()
    await snap.attachBody(insets)
    await snap.attachBodyClip()

    await snap.showMT({ animate: false })
    await snap.measureBodyMT({ left: 0, top: 24, width: 320, height: 0 })
    await snap.handleSheetLayoutChangeMT({
      detail: { left: 0, top: 0, width: 320, height: 24 },
    })
    await snap.measureIntrinsicBodyMT({ width: 320, height: 240 })
    await expect(snap.getY()).resolves.toBe(0)
    expect(writeSlot).not.toHaveBeenCalled()

    await snap.measureIntrinsicBodyMT({ width: 260, height: 280 })
    // Opens immediately on Pass #1 using the predicted parent height (24 + 280 = 304).
    await expect(snap.getY()).resolves.toBe(304)
    await snap.handleSheetLayoutChangeMT({
      detail: { left: 0, top: 0, width: 320, height: 304 },
    })
    await snap.measureBodyMT({ left: 0, top: 24, width: 320, height: 280 })
    await expect(snap.getY()).resolves.toBe(304)
    expect(entered).toHaveBeenCalledTimes(1)

    writeBody.mockClear()
    writeClip.mockClear()
    await snap.setY(340)
    await snap.setY(380)
    expect(writeBody.mock.calls.flat()).toEqual([
      { transform: 'translateY(44px)' },
      { transform: 'translateY(4px)' },
    ])
    expect(writeClip.mock.calls.flat()).toEqual([
      { transform: 'translateY(-44px)' },
      { transform: 'translateY(-4px)' },
    ])

    await snap.snapToMT(1, { animate: false })
    expect(writeClip).toHaveBeenLastCalledWith({
      transform: 'translateY(16px)',
    })
    await snap.setY(390)
    expect(writeClip).toHaveBeenLastCalledWith({ transform: 'translateY(6px)' })
    await snap.setY(400)
    expect(writeClip).toHaveBeenLastCalledWith({
      transform: 'translateY(16px)',
    })
    expect(writeSlot.mock.calls).toEqual([[{ height: '280px' }]])
    await expect(snap.getResolvedSnapOffsets()).resolves.toEqual([304, 400])

    await snap.setY(260)
    expect(writeBody).toHaveBeenLastCalledWith({
      transform: 'translateY(124px)',
    })
    await snap.setY(400)
    expect(writeBody).toHaveBeenLastCalledWith({
      transform: 'translateY(0px)',
    })

    // A transient panel width can reflow the text synchronously without moving the fit snap.
    writeBody.mockClear()
    await snap.measureBodyMT({ left: 0, top: 24, width: 240, height: 280 })
    expect(writeBody.mock.calls).toEqual([[{ left: '0px', right: '0px' }]])
    await snap.measureIntrinsicBodyMT({ width: 240, height: 360 })
    expect(writeBody).toHaveBeenCalledTimes(1)
    expect(writeSlot.mock.calls).toEqual([[{ height: '280px' }]])
    await expect(snap.getResolvedSnapOffsets()).resolves.toEqual([304, 400])
    await snap.measureBodyMT({ left: 0, top: 24, width: 320, height: 280 })
    await snap.measureIntrinsicBodyMT({ width: 260, height: 300 })
    await snap.measureBodyMT({ left: 0, top: 24, width: 320, height: 300 })
    await snap.handleSheetLayoutChangeMT({
      detail: { left: 0, top: 0, width: 320, height: 324 },
    })
    await expect(snap.getResolvedSnapOffsets()).resolves.toEqual([324, 400])
    await expect(snap.getY()).resolves.toBe(400)
    await snap.collapseMT({ animate: false })
    await expect(snap.getY()).resolves.toBe(324)

    // The React commit that resizes the panel can reattach its body ref.
    writeBody.mockClear()
    await snap.detachBody(insets)
    await snap.attachBody(insets)
    expect(writeBody).toHaveBeenLastCalledWith({
      left: '0px',
      right: '60px',
      transform: 'translateY(60px)',
    })
  })

  it.each([undefined, 24])(
    'keeps fit and percent stops stable while the panel width animates (radius %s)',
    async cornerRadius => {
      const { render: renderSheet, writeSlot } = setup(
        'bottom',
        ['fit', '80%', '100%'],
        { insets: { bottom: 8 } },
        cornerRadius,
      )
      const snap = await renderSheet({ width: 320, height: 400 })
      await snap.attachBodySlot()
      await snap.attachBody({ top: 40, right: 60 })
      await snap.showMT({ animate: false })
      await snap.measureBodyMT({ width: 320, top: 24, height: 0 })
      await snap.handleSheetLayoutChangeMT({
        detail: { width: 320, height: 24 },
      })
      await snap.measureIntrinsicBodyMT({ width: 260, height: 200 })
      await snap.measureBodyMT({ width: 320, top: 24, height: 200 })
      await snap.handleSheetLayoutChangeMT({
        detail: { width: 320, height: 224 },
      })
      await expect(snap.getY()).resolves.toBe(224)
      await expect(snap.getResolvedSnapOffsets()).resolves.toEqual([
        224,
        320,
        400,
      ])
      writeSlot.mockClear()

      await snap.snapToMT(2, {
        animationConfig: { type: 'tween', duration: 200 },
      })
      await snap.measureBodyMT({ width: 300, top: 24, height: 200 })
      await snap.measureIntrinsicBodyMT({ width: 260, height: 200 })
      await snap.measureBodyMT({ width: 220, top: 24, height: 200 })
      await snap.measureIntrinsicBodyMT({ width: 220, height: 260 })
      await advanceTimers(1000)
      await expect(snap.getY()).resolves.toBe(400)
      expect(writeSlot).not.toHaveBeenCalled()

      await snap.snapToMT(1, { animate: false })
      await expect(snap.getY()).resolves.toBe(320)
      await snap.snapToMT(0, { animate: false })
      await expect(snap.getY()).resolves.toBe(224)
    },
  )

  it('resolves fit after the slot settles inside a parent with a fixed height', async () => {
    const snap = await setup('bottom', ['fit']).render({
      width: 320,
      height: 400,
    })
    await snap.attachBodySlot()
    await snap.attachBody({ right: 60 })
    await snap.showMT({ animate: false })
    await snap.measureBodyMT({ left: 0, top: 24, width: 320, height: 0 })
    await snap.handleSheetLayoutChangeMT({
      detail: { width: 320, height: 300 },
    })
    await snap.measureIntrinsicBodyMT({ width: 260, height: 240 })
    await snap.measureBodyMT({ left: 0, top: 24, width: 320, height: 240 })
    // Native hydration can deliver an earlier, unrestricted measurement.
    await snap.measureIntrinsicBodyMT({ width: 320, height: 200 })
    await advanceTimers(16)
    await expect(snap.getY()).resolves.toBe(300)
  })

  it('recaps the measured fit height after a height-only viewport resize', async () => {
    const { render: renderSheet } = setup('bottom', ['fit'], {
      insets: { bottom: 8 },
    })
    const snap = await renderSheet({ width: 320, height: 400 })
    await snap.attachBodySlot()
    await snap.attachBody({ right: 60 })
    await snap.showMT({ animate: false })
    await snap.measureBodyMT({ left: 0, top: 24, width: 320, height: 0 })
    await snap.handleSheetLayoutChangeMT({ detail: { width: 320, height: 24 } })
    await snap.measureIntrinsicBodyMT({ width: 260, height: 480 })
    await snap.handleSheetLayoutChangeMT({
      detail: { width: 320, height: 504 },
    })
    await snap.measureBodyMT({ left: 0, top: 24, width: 320, height: 480 })
    await expect(snap.getResolvedSnapOffsets()).resolves.toEqual([392])

    const resized = await renderSheet({ width: 320, height: 600 })
    await expect(resized.getResolvedSnapOffsets()).resolves.toEqual([504])
    await expect(resized.getY()).resolves.toBe(504)
  })

  it('starts at an explicit snap even when an inset fit snap is pending', async () => {
    const { render: renderSheet } = setup('bottom', ['100%', 'fit'])
    const snap = await renderSheet({ width: 320, height: 400 }, false)
    await snap.attachBodySlot()
    await snap.showMT({ animate: false })
    await expect(snap.getResolvedSnapOffsets()).resolves.toEqual([400, -1])
    await expect(snap.getY()).resolves.toBe(400)
  })

  it('reserves remaining bottom safe area in fit mode without clipping content or double-counting gaps/footers', async () => {
    // Pure fit floating sheet (gap 8, bottom safe area 34 -> reserves 26px)
    const fitOnlyController = setup('bottom', ['fit'], {
      insets: { bottom: 8 },
    })
    const fitOnlySnap = await fitOnlyController.render({
      width: 320,
      height: 800,
    })
    await fitOnlySnap.attachBodySlot()
    await fitOnlySnap.attachBody({ top: 40, bottom: 34 })
    await fitOnlySnap.attachBodyClip()

    await fitOnlySnap.showMT({ animate: false })
    await fitOnlySnap.measureBodyMT({
      left: 0,
      top: 24,
      width: 320,
      height: 0,
    })
    await fitOnlySnap.handleSheetLayoutChangeMT({
      detail: { left: 0, top: 0, width: 320, height: 24 },
    })
    await fitOnlySnap.measureIntrinsicBodyMT({
      width: 320,
      height: 200,
    })
    expect(fitOnlyController.writeSlot).toHaveBeenLastCalledWith({
      height: '226px',
    })

    await fitOnlySnap.handleSheetLayoutChangeMT({
      detail: { left: 0, top: 0, width: 320, height: 250 },
    })
    await fitOnlySnap.measureBodyMT({
      left: 0,
      top: 24,
      width: 320,
      height: 226,
    })
    await expect(fitOnlySnap.getResolvedSnapOffsets()).resolves.toEqual([250])
    await expect(fitOnlySnap.getY()).resolves.toBe(250)
    expect(fitOnlyController.clipStyle.height).toBe('200px')

    // Adding a 20px footer leaves 6px remaining clearance (34 - 8 - 20 = 6px).
    await fitOnlySnap.attachFooter()
    await fitOnlySnap.updateFooterHeightMT(20)
    expect(fitOnlyController.writeSlot).toHaveBeenLastCalledWith({
      height: '206px',
    })
    await fitOnlySnap.handleSheetLayoutChangeMT({
      detail: { left: 0, top: 0, width: 320, height: 230 },
    })
    await fitOnlySnap.measureBodyMT({
      left: 0,
      top: 24,
      width: 320,
      height: 206,
    })
    await expect(fitOnlySnap.getResolvedSnapOffsets()).resolves.toEqual([250])
    expect(fitOnlyController.clipStyle.height).toBe('200px')

    // A 40px footer already clears 34 - 8 = 26px, so bottomReserve drops to 0.
    await fitOnlySnap.updateFooterHeightMT(40)
    expect(fitOnlyController.writeSlot).toHaveBeenLastCalledWith({
      height: '200px',
    })
  })

  it('reserves remaining bottom safe area in multi-snap fit mode', async () => {
    const multiController = setup('bottom', ['fit', '100%'], {
      insets: { bottom: 8 },
    })
    const multiSnap = await multiController.render({
      width: 320,
      height: 800,
    })
    await multiSnap.attachBodySlot()
    await multiSnap.attachBody({ top: 40, bottom: 34 })
    await multiSnap.showMT({ animate: false })
    await multiSnap.measureBodyMT({
      left: 0,
      top: 24,
      width: 320,
      height: 0,
    })
    await multiSnap.handleSheetLayoutChangeMT({
      detail: { left: 0, top: 0, width: 320, height: 24 },
    })
    await multiSnap.measureIntrinsicBodyMT({
      width: 320,
      height: 200,
    })
    expect(multiController.writeSlot).toHaveBeenLastCalledWith({
      height: '226px',
    })
    await multiSnap.handleSheetLayoutChangeMT({
      detail: { left: 0, top: 0, width: 320, height: 250 },
    })
    await multiSnap.measureBodyMT({
      left: 0,
      top: 24,
      width: 320,
      height: 226,
    })
    await expect(multiSnap.getResolvedSnapOffsets()).resolves.toEqual([
      250,
      800,
    ])
    await expect(multiSnap.getY()).resolves.toBe(250)
  })

  it('cancels a pending fit snap on close when SheetPositioner is omitted', async () => {
    const { render: renderSheet, getPresence } = setup('bottom', ['50%', 'fit'])
    const snap = await renderSheet(null, true)
    await snap.showMT({ animate: false })
    await expect(snap.getY()).resolves.toBe(400)

    await snap.snapToMT(1, { animate: false })
    await snap.closeMT({ animate: false })
    await snap.handleSheetLayoutChangeMT({ detail: { height: 260 } })
    await expect(getPresence()).resolves.toBe(PresenceState.Left)
    await expect(snap.getY()).resolves.toBe(0)
  })

  it('reconciles open snaps on viewport/snapPoint changes when SheetPositioner is omitted', async () => {
    const { render: renderSheet } = setup('bottom', ['40%', '80%'])
    const snap = await renderSheet(null, true)
    await snap.showMT({ animate: false })
    await expect(snap.getY()).resolves.toBe(320)

    const updated = await renderSheet(
      null,
      true,
      undefined,
      ['50%', '90%'],
      600,
    )
    await expect(updated.getResolvedSnapOffsets()).resolves.toEqual([300, 540])
    await expect(updated.getY()).resolves.toBe(300)
  })

  it('reserves remaining top safe area in side="top" fit mode without clipping content', async () => {
    const topController = setup('top', ['fit'])
    const topFit = await topController.render({ width: 320, height: 800 })
    await topFit.attachBodySlot()
    await topFit.attachBody({ top: 59 })
    await topFit.attachBodyClip()
    await topFit.showMT({ animate: false })

    // 12px spacer above SheetBody leaves 59 - 12 = 47px remaining top clearance
    await topFit.measureBodyMT({
      left: 0,
      top: 12,
      width: 320,
      height: 0,
    })
    await topFit.handleSheetLayoutChangeMT({
      detail: { left: 0, top: 0, width: 320, height: 28 },
    })
    await topFit.measureIntrinsicBodyMT({
      width: 320,
      height: 200,
    })
    expect(topController.writeSlot).toHaveBeenLastCalledWith({
      height: '247px',
    })

    await topFit.handleSheetLayoutChangeMT({
      detail: { left: 0, top: 0, width: 320, height: 275 },
    })
    await topFit.measureBodyMT({
      left: 0,
      top: 12,
      width: 320,
      height: 247,
    })
    await expect(topFit.getResolvedSnapOffsets()).resolves.toEqual([275])
    await expect(topFit.getY()).resolves.toBe(275)
    expect(topController.clipStyle.height).toBe('200px')
  })

  it.each(['right', 'left'] as const)(
    'resolves horizontal fit drawer width and drives zero-write drag transforms for side="%s"',
    async side => {
      const sideController = setup(side, ['fit'])
      const sideFit = await sideController.render({ width: 800, height: 1000 })
      const { writeSlot, writeBody, writeClip, clipStyle } = sideController
      await sideFit.attachBodySlot()
      await sideFit.attachBody(
        side === 'right' ? { top: 20, right: 64 } : { top: 20, left: 64 },
      )
      await sideFit.attachBodyClip()
      await sideFit.showMT({ animate: false })

      // 24px sibling on the open side leaves 64 - 24 = 40px remaining edge clearance.
      await sideFit.measureBodyMT({
        left: side === 'left' ? 24 : 0,
        top: 0,
        width: 0,
        height: 1000,
      })
      await sideFit.handleSheetLayoutChangeMT({
        detail: { left: 0, top: 0, width: 24, height: 1000 },
      })
      await sideFit.measureIntrinsicBodyMT({
        width: 220,
        height: 980,
      })
      expect(writeSlot).toHaveBeenLastCalledWith({ width: '260px' })

      await sideFit.handleSheetLayoutChangeMT({
        detail: { left: 0, top: 0, width: 284, height: 1000 },
      })
      await sideFit.measureBodyMT({
        left: side === 'left' ? 24 : 0,
        top: 0,
        width: 260,
        height: 1000,
      })
      await expect(sideFit.getResolvedSnapOffsets()).resolves.toEqual([284])
      await expect(sideFit.getY()).resolves.toBe(284)
      expect(clipStyle.width).toBe('220px')

      writeBody.mockClear()
      writeClip.mockClear()
      await sideFit.setY(160)
      await sideFit.setY(284)
      for (const spy of [writeClip, writeBody]) {
        for (const [style] of spy.mock.calls) {
          expect(style).not.toHaveProperty('width')
          expect(style).not.toHaveProperty('height')
        }
      }
      expect(writeClip.mock.calls).toEqual(
        side === 'right'
          ? [
            [{ transform: 'translateX(-124px)' }],
            [{ transform: 'translateX(0px)' }],
          ]
          : [],
      )
      expect(writeBody).toHaveBeenLastCalledWith({
        transform: 'translateX(0px)',
      })
    },
  )

  it('resolves bounded fit snap points from local viewport size and stays stable across inline re-renders', async () => {
    const controller = setup('bottom', [{ fit: { min: 166, max: '73%' } }])
    const first = await controller.render({ width: 400, height: 800 })
    const { writeSlot } = controller
    await first.attachBodySlot()
    await first.attachBody({ bottom: 34 })
    await first.attachBodyClip()
    await first.showMT({ animate: false })
    await first.measureBodyMT({ left: 0, top: 0, width: 400, height: 0 })
    await first.handleSheetLayoutChangeMT({
      detail: { left: 0, top: 0, width: 400, height: 0 },
    })
    await first.measureIntrinsicBodyMT({ width: 400, height: 60 })
    expect(writeSlot).toHaveBeenLastCalledWith({ height: '166px' })
    await first.handleSheetLayoutChangeMT({
      detail: { left: 0, top: 0, width: 400, height: 166 },
    })
    await first.measureBodyMT({
      left: 0,
      top: 0,
      width: 400,
      height: 166,
    })
    expect(first.fitMaxSize).toBe(584)
    await expect(first.getResolvedSnapOffsets()).resolves.toEqual([166])

    await first.measureIntrinsicBodyMT({ width: 400, height: 700 })
    expect(writeSlot).toHaveBeenLastCalledWith({ height: '584px' })
    await first.handleSheetLayoutChangeMT({
      detail: { left: 0, top: 0, width: 400, height: 584 },
    })
    await first.measureBodyMT({
      left: 0,
      top: 0,
      width: 400,
      height: 584,
    })
    await expect(first.getResolvedSnapOffsets()).resolves.toEqual([584])

    // Fresh inline object reference with equal bounds keeps the resolved fit state stable.
    const rerendered = await controller.render(
      { width: 400, height: 800 },
      true,
      undefined,
      [{ fit: { min: 166, max: '73%' } }],
    )
    expect(rerendered.fitMaxSize).toBe(584)
    await expect(rerendered.getResolvedSnapOffsets()).resolves.toEqual([584])
    await expect(rerendered.getY()).resolves.toBe(584)
  })
})
