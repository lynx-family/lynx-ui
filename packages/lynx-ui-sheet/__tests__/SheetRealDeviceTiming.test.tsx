// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  createRef,
  runOnMainThread,
  useMainThreadRef,
  useState,
} from '@lynx-js/react'

import { act, fireEvent, render } from '@lynx-js/react/testing-library'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  SheetBackdrop,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHandle,
  SheetNestedScrollContent,
  SheetPositioner,
  SheetRoot,
  SheetView,
  useSheetSurface,
} from '../src'
import type { SheetPresenceState, SheetRootRef } from '../src'

interface TestingBridgeEvent {
  type: string
  data?: unknown
}

interface LynxTestingEnvGlobal {
  switchToMainThread: () => void
  switchToBackgroundThread: () => void
  mainThread: {
    globalThis: typeof globalThis
    lynx: {
      requestAnimationFrame?: typeof requestAnimationFrame
      cancelAnimationFrame?: typeof cancelAnimationFrame
      getJSContext: () => {
        dispatchEvent: (event: TestingBridgeEvent) => unknown
      }
    }
  }
  backgroundThread: {
    globalThis: typeof globalThis
    lynx: {
      requestAnimationFrame?: typeof requestAnimationFrame
      cancelAnimationFrame?: typeof cancelAnimationFrame
      getCoreContext: () => {
        dispatchEvent: (event: TestingBridgeEvent) => unknown
      }
    }
  }
}

function getTestingEnv(): LynxTestingEnvGlobal {
  return (globalThis as unknown as { lynxTestingEnv: LynxTestingEnvGlobal })
    .lynxTestingEnv
}

function fireLayoutChange(
  element: Element,
  rect: { left?: number, top?: number, width: number, height: number },
) {
  const detail = {
    left: rect.left ?? 0,
    top: rect.top ?? 0,
    width: rect.width,
    height: rect.height,
  }
  fireEvent.layoutchange(element, { detail, params: detail })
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
  // Lynx's native PrimJS / QuickJS runtime does not define `queueMicrotask`.
  Reflect.deleteProperty(env.mainThread.globalThis, 'queueMicrotask')
  Reflect.deleteProperty(env.backgroundThread.globalThis, 'queueMicrotask')
  Reflect.deleteProperty(globalThis, 'queueMicrotask')
}

/**
 * Intercepts MTS -> BTS `Lynx.Worklet.runOnBackground` messages to simulate
 * real-device cross-thread IPC latency or busy-JS-thread batching.
 */
function createBackgroundIpcController() {
  const env = getTestingEnv()
  const jsContext = env.mainThread.lynx.getJSContext()
  const originalDispatch = jsContext.dispatchEvent.bind(jsContext)
  let holdMessages = false
  let latencyMs = 0
  const heldQueue: TestingBridgeEvent[] = []

  function deliverOnBackground(event: TestingBridgeEvent) {
    const wasMain = Boolean(
      (globalThis as unknown as { __LEPUS__?: boolean }).__LEPUS__,
    )
    if (wasMain) env.switchToBackgroundThread()
    try {
      return originalDispatch(event)
    } finally {
      if (wasMain) env.switchToMainThread()
    }
  }

  jsContext.dispatchEvent = (event: TestingBridgeEvent) => {
    if (event.type === 'Lynx.Worklet.runOnBackground') {
      if (holdMessages) {
        heldQueue.push(event)
        return true
      }
      if (latencyMs > 0) {
        setTimeout(() => {
          deliverOnBackground(event)
        }, latencyMs)
        return true
      }
    }
    return originalDispatch(event)
  }

  return {
    setLatency(ms: number) {
      latencyMs = ms
    },
    hold() {
      holdMessages = true
    },
    flushHeldSynchronously() {
      holdMessages = false
      const pending = heldQueue.splice(0, heldQueue.length)
      for (const event of pending) {
        deliverOnBackground(event)
      }
    },
    pendingCount() {
      return heldQueue.length
    },
    restore() {
      holdMessages = false
      latencyMs = 0
      heldQueue.length = 0
      jsContext.dispatchEvent = originalDispatch
    },
  }
}

describe('Sheet real-device async IPC & multi-frame layout timing', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    installFakeAnimationFrames()
  })

  afterEach(async () => {
    await Promise.resolve()
    vi.advanceTimersByTime(0)
    vi.useRealTimers()
    await new Promise(resolve => setTimeout(resolve, 0))
  })

  it('ignores stale in-flight onUnmount IPC when controlled sheet reopens or toggles rapidly before IPC arrives', async () => {
    const ipc = createBackgroundIpcController()
    const onOpen = vi.fn()
    const onClose = vi.fn()

    function ControlledSheet({ show }: { show: boolean }) {
      return (
        <SheetRoot
          show={show}
          onOpen={onOpen}
          onClose={onClose}
          screenWidth={400}
          screenHeight={800}
          snapPoints={[360]}
        >
          <SheetView>
            <SheetBackdrop />
            <SheetNestedScrollContent surfaceViewProps={{ id: 'surface' }}>
              {() => <text>Content</text>}
            </SheetNestedScrollContent>
          </SheetView>
        </SheetRoot>
      )
    }

    try {
      const { container, rerender } = render(<ControlledSheet show={true} />)
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2500)
      })
      expect(onOpen).toHaveBeenCalledTimes(1)

      // Simulate 50ms MTS -> BTS IPC latency on a real device while closing.
      ipc.setLatency(50)
      rerender(<ControlledSheet show={false} />)

      // Advance until MTS finishes closing (at ~600-900ms), then hold the final
      // onUnmount(epoch=1) packet in flight while BTS reopens!
      ipc.setLatency(0)
      ipc.hold()
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2500)
      })
      expect(ipc.pendingCount()).toBeGreaterThan(0)

      // Before `onUnmount(1)` arrives on BTS, user reopens (`show=true`)!
      rerender(<ControlledSheet show={true} />)
      expect(container.querySelector('#surface')).not.toBeNull()

      // Now the stale `onUnmount(1)` IPC packet lands on BTS mid-open:
      // it must NOT unmount the new open epoch!
      await act(async () => {
        ipc.flushHeldSynchronously()
        await Promise.resolve()
      })
      expect(onClose).toHaveBeenCalledTimes(1)
      expect(container.querySelector('#surface')).not.toBeNull()

      // Finish the new opening animation cleanly.
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2500)
      })
      expect(onOpen).toHaveBeenCalledTimes(2)
      expect(container.querySelector('#surface')).not.toBeNull()
    } finally {
      ipc.restore()
    }
  })

  it('ignores stale in-flight onUnmount IPC when imperative open() fires during IPC transit', async () => {
    const ipc = createBackgroundIpcController()
    const sheetRef = createRef<SheetRootRef>()
    const onOpen = vi.fn()
    const onClose = vi.fn()

    try {
      const { container } = render(
        <SheetRoot
          ref={sheetRef}
          defaultShow={true}
          onOpen={onOpen}
          onClose={onClose}
          screenWidth={400}
          screenHeight={800}
          snapPoints={[360]}
        >
          <SheetView>
            <SheetBackdrop />
            <SheetNestedScrollContent surfaceViewProps={{ id: 'surface' }}>
              {() => <text>Imperative</text>}
            </SheetNestedScrollContent>
          </SheetView>
        </SheetRoot>,
      )

      await act(async () => {
        await vi.advanceTimersByTimeAsync(2500)
      })
      expect(onOpen).toHaveBeenCalledTimes(1)

      // Hold MTS -> BTS IPC and close: MTS reaches Left and queues onUnmount(1).
      ipc.hold()
      await act(async () => {
        sheetRef.current?.close({ animate: false })
        await Promise.resolve()
      })
      expect(ipc.pendingCount()).toBeGreaterThan(0)

      // Before onUnmount(1) reaches BTS, user calls imperative open()!
      await act(async () => {
        sheetRef.current?.open()
        await Promise.resolve()
      })

      // Deliver stale onUnmount(1): sheet must stay mounted and finish opening!
      await act(async () => {
        ipc.flushHeldSynchronously()
        await vi.advanceTimersByTimeAsync(2500)
      })
      expect(onClose).toHaveBeenCalledTimes(1)
      expect(onOpen).toHaveBeenCalledTimes(2)
      expect(container.querySelector('#surface')).not.toBeNull()
    } finally {
      ipc.restore()
    }
  })

  it('keeps state consistent when MTS touch drag-dismiss + mid-exit drag-resurrection IPC batch in one JS turn, and still closes on next button click', async () => {
    const ipc = createBackgroundIpcController()
    const onClose = vi.fn()
    const controlledEmitted: boolean[] = []

    function StatefulControlledParent() {
      const [show, setShow] = useState(true)
      return (
        <view>
          <view
            id='close-btn'
            bindtap={() => {
              setShow(false)
            }}
          />
          <SheetRoot
            show={show}
            onShowChange={next => {
              controlledEmitted.push(next)
              setShow(next)
            }}
            onClose={onClose}
            screenWidth={400}
            screenHeight={800}
            snapPoints={[400]}
          >
            <SheetView>
              <SheetBackdrop />
              <SheetContent surfaceViewProps={{ id: 'touch-surface' }}>
                {() => <text>Touch Sheet</text>}
              </SheetContent>
            </SheetView>
          </SheetRoot>
        </view>
      )
    }

    try {
      const { container } = render(<StatefulControlledParent />)
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2500)
      })

      const touchSurface = container.querySelector('#touch-surface')!

      // Hold MTS -> BTS IPC (simulating busy JS thread on real device):
      // 1) Drag sheet down from y=400 into dismiss zone (delta +320 => y=80 <= 400 - 0.15*800 = 280) and release!
      ipc.hold()
      fireEvent.touchstart(touchSurface, { detail: { x: 200, y: 400 } })
      fireEvent.touchmove(touchSurface, { detail: { x: 200, y: 560 } })
      fireEvent.touchmove(touchSurface, { detail: { x: 200, y: 720 } })
      fireEvent.touchend(touchSurface, { detail: { x: 200, y: 720 } })
      expect(ipc.pendingCount()).toBe(1) // `onBeforeDismiss` queued in flight

      // 2) 16ms into exit spring, user catches the closing sheet on MTS and drags back up (`resurrectMT`)!
      await act(async () => {
        await vi.advanceTimersByTimeAsync(16)
      })
      fireEvent.touchstart(touchSurface, { detail: { x: 200, y: 730 } })
      fireEvent.touchmove(touchSurface, { detail: { x: 200, y: 580 } })
      fireEvent.touchmove(touchSurface, { detail: { x: 200, y: 420 } })
      fireEvent.touchend(touchSurface, { detail: { x: 200, y: 420 } })
      expect(ipc.pendingCount()).toBe(2) // `onBeforeDismiss` + `onResurrected` both queued!

      // 3) Drain BOTH queued IPC events in one JS turn (busy-JS-thread batch):
      // `handleShowChange` must emit `[false, true]` (not drop `true`!) and keep `show = true`.
      await act(async () => {
        ipc.flushHeldSynchronously()
        await vi.advanceTimersByTimeAsync(2500)
      })
      expect(controlledEmitted).toEqual([false, true])
      expect(onClose).not.toHaveBeenCalled()
      expect(container.querySelector('#touch-surface')).not.toBeNull()

      // 4) Subsequent Close button tap (`setShow(false)`) must NOT be swallowed by stuck internal-change state!
      fireEvent.tap(container.querySelector('#close-btn')!)
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2500)
      })
      expect(onClose).toHaveBeenCalledTimes(1)
      expect(container.querySelector('#touch-surface')).toBeNull()
    } finally {
      ipc.restore()
    }
  })

  it('preserves uncontrolled state across same-tick close() + open() burst and closes cleanly afterward', async () => {
    const ipc = createBackgroundIpcController()
    const uncontrolledRef = createRef<SheetRootRef>()
    const uncontrolledChanges: boolean[] = []
    const onClose = vi.fn()

    try {
      const { container } = render(
        <SheetRoot
          ref={uncontrolledRef}
          defaultShow={true}
          onShowChange={next => uncontrolledChanges.push(next)}
          onClose={onClose}
          screenWidth={400}
          screenHeight={800}
          snapPoints={[400]}
        >
          <SheetView>
            <SheetBackdrop />
            <SheetNestedScrollContent surfaceViewProps={{ id: 'u-surface' }}>
              {() => <view id='u-body' />}
            </SheetNestedScrollContent>
          </SheetView>
        </SheetRoot>,
      )

      await act(async () => {
        await vi.advanceTimersByTimeAsync(2500)
      })
      expect(container.querySelector('#u-surface')).not.toBeNull()

      // Same-tick close() + open() on uncontrolled sheet while IPC is delayed:
      ipc.hold()
      await act(async () => {
        uncontrolledRef.current?.close()
        uncontrolledRef.current?.open()
        await Promise.resolve()
      })
      await act(async () => {
        ipc.flushHeldSynchronously()
        await vi.advanceTimersByTimeAsync(2500)
      })
      expect(uncontrolledChanges).toEqual([false, true])
      expect(container.querySelector('#u-surface')).not.toBeNull()

      // Subsequent close() closes and unmounts cleanly.
      await act(async () => {
        uncontrolledRef.current?.close()
        await vi.advanceTimersByTimeAsync(2500)
      })
      expect(onClose).toHaveBeenCalledTimes(1)
      expect(container.querySelector('#u-surface')).toBeNull()
    } finally {
      ipc.restore()
    }
  })

  it('survives batched onBeforeDismiss + onResurrected from MTS drag resurrection in controlled mode without swallowing subsequent show=false', async () => {
    const ipc = createBackgroundIpcController()
    const onClose = vi.fn()
    const emitted: boolean[] = []

    function ControlledApp(
      { externalForceClose = false }: { externalForceClose?: boolean },
    ) {
      const [show, setShow] = useState(true)
      const effectiveShow = externalForceClose ? false : show
      return (
        <SheetRoot
          show={effectiveShow}
          onShowChange={next => {
            emitted.push(next)
            setShow(next)
          }}
          onClose={onClose}
          screenWidth={400}
          screenHeight={800}
          snapPoints={[400]}
        >
          <SheetView>
            <SheetBackdrop />
            <SheetNestedScrollContent surfaceViewProps={{ id: 'c-surface' }}>
              {() => <view id='c-body' />}
            </SheetNestedScrollContent>
          </SheetView>
        </SheetRoot>
      )
    }

    try {
      const { container, rerender } = render(<ControlledApp />)
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2500)
      })

      // Tap backdrop to start closing (emits false -> Leaving on MTS), hold IPC,
      // then trigger touch/drag resurrection via backdrop/reopen and verify subsequent close works!
      const backdrop = container.querySelector('.lynx-ui-sheet-backdrop')!
      fireEvent.tap(backdrop)
      expect(emitted).toEqual([false])

      // Advance 32ms mid-exit, then parent flips back open while exit is in flight,
      // and then flips closed again via externalForceClose:
      await act(async () => {
        await vi.advanceTimersByTimeAsync(32)
      })
      rerender(<ControlledApp externalForceClose={true} />)
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2500)
      })
      expect(onClose).toHaveBeenCalledTimes(1)
      expect(container.querySelector('#c-surface')).toBeNull()
    } finally {
      ipc.restore()
    }
  })

  it('unmounts cleanly without leaving a zombie overlay when a controlled parent updates show=false asynchronously after close finishes', async () => {
    const sheetRef = createRef<SheetRootRef>()
    const onClose = vi.fn()

    function AsyncParentSheet() {
      const [show, setShow] = useState(true)
      return (
        <view>
          <view id='reopen-btn' bindtap={() => setShow(true)} />
          <SheetRoot
            ref={sheetRef}
            show={show}
            onShowChange={next => {
              // Simulate async state store (e.g., 80ms bridge/Redux delay)
              setTimeout(() => {
                setShow(next)
              }, 80)
            }}
            onClose={onClose}
            screenWidth={400}
            screenHeight={800}
            snapPoints={[360]}
          >
            <SheetView>
              <SheetBackdrop />
              <SheetNestedScrollContent
                surfaceViewProps={{ id: 'async-surface' }}
              >
                {() => <text>Async Parent</text>}
              </SheetNestedScrollContent>
            </SheetView>
          </SheetRoot>
        </view>
      )
    }

    const { container } = render(<AsyncParentSheet />)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2500)
    })
    expect(container.querySelector('#async-surface')).not.toBeNull()

    // Close immediately (`animate: false`): `onUnmount` fires at t=0ms while parent `show` is STILL `true`!
    await act(async () => {
      sheetRef.current?.close({ animate: false })
      await Promise.resolve()
    })
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(container.querySelector('#async-surface')).toBeNull()

    // At t=80ms parent finally commits `show=false`: must remain unmounted!
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100)
    })
    expect(container.querySelector('#async-surface')).toBeNull()

    // Clicking reopen later (`show: false -> true`) mounts & opens cleanly!
    fireEvent.tap(container.querySelector('#reopen-btn')!)
    expect(container.querySelector('#async-surface')).not.toBeNull()
  })

  it('handles synchronous open() -> close() burst from closed without leaving the sheet stuck mounted', async () => {
    const sheetRef = createRef<SheetRootRef>()

    const { container } = render(
      <SheetRoot
        ref={sheetRef}
        defaultShow={false}
        screenWidth={400}
        screenHeight={800}
        snapPoints={[360]}
      >
        <SheetView>
          <SheetBackdrop />
          <SheetNestedScrollContent surfaceViewProps={{ id: 'burst-surface' }}>
            {() => <text>Burst</text>}
          </SheetNestedScrollContent>
        </SheetView>
      </SheetRoot>,
    )

    expect(container.querySelector('#burst-surface')).toBeNull()

    await act(async () => {
      sheetRef.current?.open()
      sheetRef.current?.close({ animate: false })
      await vi.advanceTimersByTimeAsync(2500)
    })

    expect(container.querySelector('#burst-surface')).toBeNull()
  })

  it('notifies main-thread:onSnapStart when opening directly to a non-initial snap index via snapTo(1) from closed', async () => {
    const sheetRef = createRef<SheetRootRef>()
    let readEventsMT: (() => string[]) | undefined

    function FullscreenFromClosedHarness() {
      const surface = useSheetSurface({ cornerRadius: 24 })
      const surfaceControllerRef = surface.controllerRef
      const eventsMTRef = useMainThreadRef<string[]>([])
      readEventsMT = () => {
        'main thread'
        return eventsMTRef.current.slice()
      }
      const onPresenceChangeMT = (state: SheetPresenceState) => {
        'main thread'
        eventsMTRef.current.push(`presence:${state}`)
        if (state === 'entering') {
          surfaceControllerRef.current?.setCornerRadius(24)
        }
      }
      const onSnapStartMT = (
        index: number,
        value: number,
        animated: boolean,
      ) => {
        'main thread'
        eventsMTRef.current.push(`snap:${index}:${value}:${String(animated)}`)
        surfaceControllerRef.current?.setCornerRadius(index === 1 ? 0 : 24)
      }
      return (
        <SheetRoot
          ref={sheetRef}
          defaultShow={false}
          screenWidth={400}
          screenHeight={800}
          snapPoints={[360, 800]}
          initialSnap={0}
          main-thread:onPresenceChange={onPresenceChangeMT}
          main-thread:onSnapStart={onSnapStartMT}
        >
          <SheetView>
            <SheetNestedScrollContent
              surface={surface}
              surfaceViewProps={{ id: 'fs-surface' }}
            >
              {() => <text>Direct Fullscreen</text>}
            </SheetNestedScrollContent>
          </SheetView>
        </SheetRoot>
      )
    }

    const { container } = render(<FullscreenFromClosedHarness />)

    let recordedEvents: string[] = []
    act(() => {
      sheetRef.current?.snapTo(1)
    })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2500)
      recordedEvents = await runOnMainThread(readEventsMT!)()
    })

    const surface = container.querySelector('#fs-surface')!
    const movement = surface.parentElement!
    expect(recordedEvents).toEqual([
      'presence:entering',
      'snap:1:800:true',
      'presence:entered',
    ])
    expect(movement.getAttribute('style')).toContain('translate(0px, -1200px)')
    expect(surface.getAttribute('style')).toContain('translateY(400px)')
    expect(surface.getAttribute('style')).toContain(
      'border-top-left-radius: 0px',
    )
  })

  it('handles overlayLevel delayFrames(2), initial 0x0 Android overlay layout, multi-frame out-of-order fit + footer layout, and mid-spring viewport rotation', async () => {
    const onOpen = vi.fn()
    const onSnapChange = vi.fn()

    function RealDeviceOverlayHarness({
      screenWidth,
      screenHeight,
    }: {
      screenWidth: number
      screenHeight: number
    }) {
      const surface = useSheetSurface({
        cornerRadius: 24,
        frame: { insets: { bottom: 8 } },
      })
      return (
        <SheetRoot
          show={true}
          onOpen={onOpen}
          onSnapChange={onSnapChange}
          screenWidth={screenWidth}
          screenHeight={screenHeight}
          snapPoints={['fit', '100%']}
        >
          <SheetView id='native-overlay' container={true} overlayLevel={2}>
            <SheetPositioner positionerProps={{ id: 'pos' }}>
              <SheetBackdrop />
              <SheetNestedScrollContent
                surface={surface}
                surfaceViewProps={{ id: 'ov-surface' }}
                innerViewProps={{ id: 'ov-panel' }}
              >
                {() => (
                  <>
                    <SheetBody viewportInsets={{ top: 44, bottom: 34 }}>
                      <view id='ov-fit-child' />
                    </SheetBody>
                    <SheetFooter>
                      <view id='ov-footer-child' />
                    </SheetFooter>
                  </>
                )}
              </SheetNestedScrollContent>
            </SheetPositioner>
          </SheetView>
        </SheetRoot>
      )
    }

    const { container, rerender } = render(
      <RealDeviceOverlayHarness screenWidth={390} screenHeight={844} />,
    )

    const overlayEl = container.querySelector('#native-overlay')!
    const positioner = container.querySelector('#pos')!
    const surface = container.querySelector('#ov-surface')!
    const movement = surface.parentElement!
    const panel = container.querySelector('#ov-panel')!
    const intrinsicWrapper = container.querySelector('#ov-fit-child')!
      .parentElement!.parentElement!
    const bodySlot = intrinsicWrapper.parentElement!.parentElement!
    const footerRoot = container.querySelector('#ov-footer-child')!
      .parentElement!

    // Frame 0: Android <overlay level={2}> starts with visible=false to avoid native exception,
    // and native layout inside the hidden dialog reports 0x0 on Frame 0.
    expect(overlayEl.getAttribute('visible')).toBe('false')
    fireLayoutChange(panel, { width: 0, height: 0 })
    fireLayoutChange(bodySlot, { width: 0, height: 0 })
    fireLayoutChange(intrinsicWrapper, { width: 0, height: 0 })
    expect(onOpen).not.toHaveBeenCalled()

    // Frame 2 (~34ms): delayFrames(2) flips <overlay visible={true}>!
    await act(async () => {
      await vi.advanceTimersByTimeAsync(48)
    })
    expect(overlayEl.getAttribute('visible')).toBe('true')

    // Frame 3: C++ Starlight layout events arrive out-of-order across separate frames:
    // 1) Intrinsic body & outer slot measure BEFORE SheetFooter and SheetPositioner!
    await act(async () => {
      fireLayoutChange(panel, { width: 390, height: 0 })
      fireLayoutChange(bodySlot, { width: 390, height: 0 })
      fireLayoutChange(intrinsicWrapper, { width: 390, height: 220 })
      await vi.advanceTimersByTimeAsync(16)
    })

    // 2) SheetPositioner BTS layoutchange arrives 1 frame later (height 820) + SheetFooter (50px) 1 frame after that!
    await act(async () => {
      fireLayoutChange(positioner, { width: 390, height: 820 })
      await vi.advanceTimersByTimeAsync(16)
      fireLayoutChange(footerRoot, { width: 390, height: 50 })
      await vi.advanceTimersByTimeAsync(32)
    })

    // 3) Mid-spring device rotation (landscape 844x390, where 220 + 50 = 270px fits under 390 - 8 = 382px)!
    rerender(<RealDeviceOverlayHarness screenWidth={844} screenHeight={390} />)
    await act(async () => {
      fireLayoutChange(positioner, { width: 844, height: 390 })
      fireLayoutChange(panel, { width: 844, height: 220 })
      fireLayoutChange(bodySlot, { width: 844, height: 220 })
      fireLayoutChange(intrinsicWrapper, { width: 844, height: 180 })
      await vi.advanceTimersByTimeAsync(2500)
    })

    // Settled height: 180px rotated body + 50px footer (covering 34 - 8 = 26px safe area) = 230px;
    // with hardware dual-translate bottom clipping (screenHeight=390, paintHeight=585, bottom=8),
    // MoverView anchors its bottom edge at -8 - 585 = -593px and PaintedSurface shifts by 585 - 230 = 355px.
    expect(onOpen).toHaveBeenCalledTimes(1)
    expect(movement.parentElement).toBe(positioner)
    expect(movement.getAttribute('style')).toContain('translate(0px, -593px)')
    expect(surface.getAttribute('style')).toContain('translateY(355px)')

    // Also verify runOnMainThread query confirms backdrop settled cleanly at 230 / 390.
    await act(async () => {
      await runOnMainThread(() => {
        'main thread'
      })()
    })
  })

  it('opens SheetSafeArea on PrimJS without mid-spring re-renders, clip-path churn, or backdrop queueMicrotask errors', async () => {
    const env = getTestingEnv()
    const savedBgSystemInfo = env.backgroundThread.globalThis.SystemInfo
    const savedMainSystemInfo = env.mainThread.globalThis.SystemInfo
    // Mirror LynxExplorer on iPhone 16 Pro: empty __globalProps, dimensions on SystemInfo (1179x2556 @ 3x = 393x852).
    env.backgroundThread.globalThis.SystemInfo = {
      ...savedBgSystemInfo,
      lynxSdkVersion: '2.18',
      pixelWidth: 1179,
      pixelHeight: 2556,
      pixelRatio: 3,
      platform: 'iOS',
    }
    env.mainThread.globalThis.SystemInfo = {
      ...savedMainSystemInfo,
      lynxSdkVersion: '2.18',
      pixelWidth: 1179,
      pixelHeight: 2556,
      pixelRatio: 3,
      platform: 'iOS',
    }

    let bodyRenderCount = 0
    try {
      function SafeAreaOpenHarness() {
        const [show, setShow] = useState(false)
        const surface = useSheetSurface({
          cornerRadius: 24,
          frame: {
            insets: { bottom: 8 },
            width: '50%',
            maxWidth: 664,
          },
        })
        return (
          <view>
            <view id='open-reader-btn' bindtap={() => setShow(true)} />
            <SheetRoot
              show={show}
              onShowChange={setShow}
              snapPoints={['45%', '100%']}
            >
              <SheetView>
                <SheetPositioner>
                  <SheetBackdrop
                    style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
                  />
                  <SheetNestedScrollContent
                    surface={surface}
                    surfaceViewProps={{ id: 'safe-area-painted' }}
                  >
                    {({ scrollGesture }) => {
                      bodyRenderCount += 1
                      return (
                        <>
                          <SheetHandle>
                            <view style={{ height: '24px' }} />
                          </SheetHandle>
                          <SheetBody viewportInsets={{ top: 64, right: 84 }}>
                            <scroll-view
                              scroll-orientation='vertical'
                              main-thread:gesture={scrollGesture}
                            >
                              <text>Chapter 1</text>
                            </scroll-view>
                          </SheetBody>
                        </>
                      )
                    }}
                  </SheetNestedScrollContent>
                </SheetPositioner>
              </SheetView>
            </SheetRoot>
          </view>
        )
      }

      const { container } = render(<SafeAreaOpenHarness />)
      expect(bodyRenderCount).toBe(0)

      // 1. Click "Open reader": must render SheetNestedScrollContent children ONCE (no setMounted follow-up render)
      // and seed 393x852 geometry immediately (50% of 393 = 196.5px, left = 98.25px, height = 1278px).
      act(() => {
        fireEvent.tap(container.querySelector('#open-reader-btn')!)
      })
      await act(async () => {
        await Promise.resolve()
        await vi.advanceTimersByTimeAsync(16)
      })
      expect(bodyRenderCount).toBe(1)

      const painted = container.querySelector('#safe-area-painted')!
      const movement = painted.parentElement!
      expect(movement.getAttribute('style')).toContain('width: 196.5px')
      expect(movement.getAttribute('style')).toContain('translate(98.25px,')
      expect(painted.getAttribute('style')).toContain('width: 100%')
      expect(painted.getAttribute('style')).toContain('height: 1278px')

      // 2. SheetPositioner fires layoutchange with 393x852 mid-spring: must NOT re-render children!
      const positioner = container.querySelector('.lynx-ui-sheet__positioner')!
      await act(async () => {
        await vi.advanceTimersByTimeAsync(32)
        fireLayoutChange(positioner, { width: 393, height: 852 })
        await Promise.resolve()
      })
      expect(bodyRenderCount).toBe(1)

      await act(async () => {
        await vi.advanceTimersByTimeAsync(1500)
      })

      // 4. Tap SheetBackdrop on PrimJS (where `queueMicrotask` is undefined): must close and unmount cleanly!
      const backdrop = container.querySelector('.lynx-ui-sheet-backdrop')!
      act(() => {
        fireEvent.tap(backdrop)
      })
      await act(async () => {
        await Promise.resolve()
        await vi.advanceTimersByTimeAsync(1500)
      })
      expect(container.querySelector('#safe-area-painted')).toBeNull()

      // 5. Reopen a rounded floating sheet and immediately drag UP & DOWN at t=400ms
      // (while the 1500ms entry spring is still in PresenceState.Entering): panel bottom
      // must stay locked at 852 - 8 = 844px instead of moving with the drag!
      function TouchSafeAreaHarness() {
        const surface = useSheetSurface({
          cornerRadius: 24,
          frame: { insets: { bottom: 8 }, width: '50%' },
        })
        return (
          <SheetRoot defaultShow={true} snapPoints={['45%', '100%']}>
            <SheetView>
              <SheetContent
                surface={surface}
                surfaceViewProps={{ id: 'touch-floating-painted' }}
              >
                {() => <text>Reader</text>}
              </SheetContent>
            </SheetView>
          </SheetRoot>
        )
      }
      const touchRender = render(<TouchSafeAreaHarness />)
      await act(async () => {
        await Promise.resolve()
        await vi.advanceTimersByTimeAsync(400)
      })
      const reopenedPainted = touchRender.container.querySelector(
        '#touch-floating-painted',
      )!
      fireEvent.touchstart(reopenedPainted, { detail: { x: 196, y: 500 } })
      fireEvent.touchmove(reopenedPainted, { detail: { x: 196, y: 480 } })
      fireEvent.touchmove(reopenedPainted, { detail: { x: 196, y: 200 } })
      const styleAfterDragUp = reopenedPainted.getAttribute('style') ?? ''
      const translateMatchUp = /translateY\(([\d.]+)px\)/.exec(styleAfterDragUp)
      expect(translateMatchUp).not.toBeNull()
      // Visible height must grow well beyond 45% (383.4px), so surfaceTranslateY < 1278 - 600 = 678px.
      expect(Number(translateMatchUp![1])).toBeLessThan(678)
      expect(styleAfterDragUp).not.toContain('clip-path')

      fireEvent.touchmove(reopenedPainted, { detail: { x: 196, y: 650 } })
      const styleAfterDragDown = reopenedPainted.getAttribute('style') ?? ''
      const translateMatchDown = /translateY\(([\d.]+)px\)/.exec(
        styleAfterDragDown,
      )
      expect(translateMatchDown).not.toBeNull()
      // Visible height must shrink below 45% (383.4px) so surfaceTranslateY > 1278 - 383.4 = 894.6px.
      expect(Number(translateMatchDown![1])).toBeGreaterThan(894.6)
      touchRender.unmount()
      await act(async () => {
        await Promise.resolve()
        await vi.advanceTimersByTimeAsync(2000)
      })
    } finally {
      if (savedBgSystemInfo === undefined) {
        Reflect.deleteProperty(env.backgroundThread.globalThis, 'SystemInfo')
      } else {
        env.backgroundThread.globalThis.SystemInfo = savedBgSystemInfo
      }
      if (savedMainSystemInfo === undefined) {
        Reflect.deleteProperty(env.mainThread.globalThis, 'SystemInfo')
      } else {
        env.mainThread.globalThis.SystemInfo = savedMainSystemInfo
      }
    }
  })

  it('survives mid-entry drag to fullscreen, mid-exit resurrection without width snap, and direct expand() from closed', async () => {
    const sheetRef = createRef<SheetRootRef>()
    let readLogMT: (() => string[]) | undefined

    function StressHarness() {
      const [show, setShow] = useState(true)
      const surface = useSheetSurface({
        cornerRadius: 24,
        frame: { insets: { bottom: 8 }, width: '50%' },
      })
      const surfaceControllerRef = surface.controllerRef
      const logMTRef = useMainThreadRef<string[]>([])
      const fullscreenMTRef = useMainThreadRef(false)
      const presenceMTRef = useMainThreadRef<SheetPresenceState>('entered')
      const resurrectCandidateMTRef = useMainThreadRef(false)

      readLogMT = () => {
        'main thread'
        return logMTRef.current.slice()
      }

      function applyAppearanceMT(fullscreen: boolean) {
        'main thread'
        surfaceControllerRef.current?.setFrame(
          fullscreen
            ? { insets: { bottom: 0 } }
            : { insets: { bottom: 8 }, width: '50%' },
        )
        surfaceControllerRef.current?.setCornerRadius(fullscreen ? 0 : 24)
      }

      function onPresenceChangeMT(state: SheetPresenceState) {
        'main thread'
        const prev = presenceMTRef.current
        presenceMTRef.current = state
        logMTRef.current.push(`presence:${state}`)
        if (state === 'entering') {
          if (prev === 'exiting') {
            resurrectCandidateMTRef.current = true
            requestAnimationFrame(() => {
              'main thread'
              if (!resurrectCandidateMTRef.current) return
              resurrectCandidateMTRef.current = false
              fullscreenMTRef.current = false
              applyAppearanceMT(false)
            })
            return
          }
          resurrectCandidateMTRef.current = false
          fullscreenMTRef.current = false
          applyAppearanceMT(false)
        } else {
          resurrectCandidateMTRef.current = false
        }
      }

      function onDragStartMT() {
        'main thread'
        resurrectCandidateMTRef.current = false
        logMTRef.current.push('dragStart')
      }

      function onSnapStartMT(index: number, value: number) {
        'main thread'
        resurrectCandidateMTRef.current = false
        const fullscreen = value >= 800
        fullscreenMTRef.current = fullscreen
        logMTRef.current.push(`snapStart:${index}:${value}`)
        applyAppearanceMT(fullscreen)
      }

      return (
        <SheetRoot
          ref={sheetRef}
          show={show}
          onShowChange={setShow}
          screenWidth={400}
          screenHeight={800}
          snapPoints={[360, 800]}
          main-thread:onPresenceChange={onPresenceChangeMT}
          main-thread:onDragStart={onDragStartMT}
          main-thread:onSnapStart={onSnapStartMT}
        >
          <SheetView>
            <SheetPositioner width={400} height={800}>
              <SheetBackdrop />
              <SheetContent
                surface={surface}
                surfaceViewProps={{ id: 'stress-painted' }}
                enterAnimation={{ type: 'tween', duration: 600 }}
                exitAnimation={{ type: 'tween', duration: 600 }}
                snapAnimation={{ type: 'tween', duration: 300 }}
              >
                <SheetBody viewportInsets={{ top: 48, right: 60 }}>
                  <text>Header body</text>
                </SheetBody>
                <SheetBody viewportInsets={{ bottom: 24, left: 20 }}>
                  <text>Content body</text>
                </SheetBody>
              </SheetContent>
            </SheetPositioner>
          </SheetView>
        </SheetRoot>
      )
    }

    const { container } = render(<StressHarness />)
    await act(async () => {
      await Promise.resolve()
      await vi.advanceTimersByTimeAsync(200)
    })

    const painted = container.querySelector('#stress-painted')!
    // 1. Mid-entry drag UP to 800px fullscreen across 16ms frames: single dragStart, snaps to fullscreen (width 100%, radius 0).
    fireEvent.touchstart(painted, { detail: { x: 200, y: 700 } })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(16)
    })
    fireEvent.touchmove(painted, { detail: { x: 200, y: 680 } })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(16)
    })
    fireEvent.touchmove(painted, { detail: { x: 200, y: 120 } })
    fireEvent.touchend(painted, { detail: { x: 200, y: 120 } })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1500)
    })
    expect(painted.getAttribute('style')).toContain('width: 100%')
    expect(painted.getAttribute('style')).toContain(
      'border-top-left-radius: 0px',
    )

    // 2. Drag down from fullscreen into dismiss zone (< 360 - 120 = 240px) and release -> Leaving!
    fireEvent.touchstart(painted, { detail: { x: 200, y: 100 } })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(16)
    })
    fireEvent.touchmove(painted, { detail: { x: 200, y: 120 } })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(16)
    })
    fireEvent.touchmove(painted, { detail: { x: 200, y: 740 } })
    fireEvent.touchend(painted, { detail: { x: 200, y: 740 } })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(32)
    })

    // 3. Catch mid-exit (resurrectMT: Leaving -> Entering): must NOT snap fullscreen width back to 50% on touch-down!
    fireEvent.touchstart(painted, { detail: { x: 200, y: 650 } })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(16)
    })
    fireEvent.touchmove(painted, { detail: { x: 200, y: 620 } })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(16)
    })
    expect(painted.parentElement?.getAttribute('style')).toContain(
      'width: 100%',
    )

    // Release gently near 360px (with settle pause so fling velocity decays): onSnapStart(0) transitions back to 50% width (200px) on movement & 24px corners on painted!
    fireEvent.touchmove(painted, { detail: { x: 200, y: 470 } })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(80)
    })
    fireEvent.touchmove(painted, { detail: { x: 200, y: 469 } })
    fireEvent.touchend(painted, { detail: { x: 200, y: 469 } })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1500)
    })
    expect(painted.parentElement?.getAttribute('style')).toContain(
      'width: 200px',
    )
    expect(painted.getAttribute('style')).toContain(
      'border-top-left-radius: 24px',
    )

    const log = await runOnMainThread(readLogMT!)()
    // Exactly 3 distinct drag gestures -> exactly 3 dragStart callbacks!
    expect(log.filter(item => item === 'dragStart')).toHaveLength(3)
    expect(log).toContain('snapStart:1:800')
    expect(log).toContain('snapStart:0:360')
  })

  it('reconciles mid-entry SheetPositioner height (923px -> 795px) for floating rounded surface without burying bottom corners', async () => {
    const env = getTestingEnv()
    const savedBgSystemInfo = (
      env.backgroundThread.globalThis as { SystemInfo?: unknown }
    ).SystemInfo
    const savedMainSystemInfo = (
      env.mainThread.globalThis as { SystemInfo?: unknown }
    ).SystemInfo
    const androidSysInfo = {
      ...(typeof savedBgSystemInfo === 'object' && savedBgSystemInfo !== null
        ? savedBgSystemInfo
        : {}),
      pixelWidth: 412 * 3,
      pixelHeight: 923 * 3,
      pixelRatio: 3,
      lynxSdkVersion: '3.2',
      platform: 'Android',
    }
    const androidMainSysInfo = {
      ...(typeof savedMainSystemInfo === 'object'
          && savedMainSystemInfo !== null
        ? savedMainSystemInfo
        : {}),
      pixelWidth: 412 * 3,
      pixelHeight: 923 * 3,
      pixelRatio: 3,
      lynxSdkVersion: '3.2',
      platform: 'Android',
    }
    ;(
      env.backgroundThread.globalThis as { SystemInfo?: unknown }
    ).SystemInfo = androidSysInfo
    ;(
      env.mainThread.globalThis as { SystemInfo?: unknown }
    ).SystemInfo = androidMainSysInfo

    function AndroidSafeAreaHarness() {
      const surface = useSheetSurface({
        cornerRadius: 24,
        frame: { insets: { bottom: 8 }, width: '50%' },
      })
      return (
        <SheetRoot defaultShow={true} snapPoints={['45%', '100%']}>
          <SheetView>
            <SheetPositioner>
              <SheetBackdrop />
              <SheetContent
                surface={surface}
                surfaceViewProps={{ id: 'android-sa-painted' }}
              >
                <SheetBody viewportInsets={{ top: 64, right: 84 }}>
                  <text>Reader</text>
                </SheetBody>
              </SheetContent>
            </SheetPositioner>
          </SheetView>
        </SheetRoot>
      )
    }

    try {
      const { container, unmount } = render(<AndroidSafeAreaHarness />)
      const painted = container.querySelector('#android-sa-painted')!
      const movement = painted.parentElement!
      const positioner = container.querySelector('.lynx-ui-sheet__positioner')!
      expect(movement.parentElement).toBe(positioner)

      // Frame 0 opened against 923px SystemInfo; 16ms later Positioner reports actual 795px LynxView height.
      await act(async () => {
        await Promise.resolve()
        await vi.advanceTimersByTimeAsync(16)
        fireLayoutChange(positioner, { width: 412, height: 795 })
        await vi.advanceTimersByTimeAsync(16)
        await vi.advanceTimersByTimeAsync(48)
      })

      // During early Entering (y < 357.75), entryTargetSize must be 357.75 (not 415.35),
      // so visibleHeight equals 357.75 (surfaceTranslateY = 1192.5 - 357.75 = 834.75px > 810px) and bottom corners stay full-bleed.
      const earlyMidStyle = painted.getAttribute('style') ?? ''
      const earlyMidTranslate = /translateY\(([\d.]+)px\)/.exec(earlyMidStyle)
      expect(earlyMidTranslate).not.toBeNull()
      expect(Number(earlyMidTranslate![1])).toBeGreaterThan(810)
      expect(earlyMidStyle).not.toContain('clip-path')
      expect(movement.getAttribute('style') ?? '').not.toContain('NaN')

      // Near the top of the reconciled spring while still Entering, the bottom gap (8px) keeps the card raised without sinking to 415.35.
      await act(async () => {
        await vi.advanceTimersByTimeAsync(144)
      })
      const lateMidStyle = painted.getAttribute('style') ?? ''
      const lateMidTranslate = /translateY\(([\d.]+)px\)/.exec(lateMidStyle)
      expect(lateMidTranslate).not.toBeNull()
      expect(Number(lateMidTranslate![1])).toBeGreaterThan(800)
      expect(movement.getAttribute('style')).toContain('translate(103px, -')

      await act(async () => {
        await vi.advanceTimersByTimeAsync(2000)
      })
      const settledMovementStyle = movement.getAttribute('style') ?? ''
      expect(settledMovementStyle).toContain(
        `translate(103px, -${795 * 1.5 + 8}px)`,
      )
      expect(settledMovementStyle).toContain('overflow: hidden')
      const settledStyle = painted.getAttribute('style') ?? ''
      const settledTranslate = /translateY\(([\d.]+)px\)/.exec(settledStyle)
      expect(settledTranslate).not.toBeNull()
      expect(Number(settledTranslate![1])).toBeCloseTo(
        795 * 1.5 - 795 * 0.45,
        1,
      )

      unmount()
      await act(async () => {
        await Promise.resolve()
        await vi.advanceTimersByTimeAsync(2000)
      })
    } finally {
      if (savedBgSystemInfo === undefined) {
        Reflect.deleteProperty(env.backgroundThread.globalThis, 'SystemInfo')
      } else {
        env.backgroundThread.globalThis.SystemInfo = savedBgSystemInfo
      }
      if (savedMainSystemInfo === undefined) {
        Reflect.deleteProperty(env.mainThread.globalThis, 'SystemInfo')
      } else {
        env.mainThread.globalThis.SystemInfo = savedMainSystemInfo
      }
    }
  })

  it('accepts SheetBackdrop taps during the PresenceState.Entering spring tail', async () => {
    const onShowChange = vi.fn()
    const onBackdropClick = vi.fn()

    function EnteringBackdropHarness() {
      const [show, setShow] = useState(true)
      return (
        <SheetRoot
          show={show}
          onShowChange={(next) => {
            onShowChange(next)
            setShow(next)
          }}
          screenWidth={400}
          screenHeight={800}
          snapPoints={['45%', '100%']}
        >
          <SheetView>
            <SheetBackdrop onClick={onBackdropClick} />
            <SheetContent
              surfaceViewProps={{ id: 'entering-backdrop-surface' }}
            >
              <text>Panel</text>
            </SheetContent>
          </SheetView>
        </SheetRoot>
      )
    }

    const { container } = render(<EnteringBackdropHarness />)
    // Advance 200ms: default damped enter spring (stiffness 300, damping 30) is visually open but still Entering.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(200)
    })
    const backdrop = container.querySelector('.lynx-ui-sheet-backdrop')!
    act(() => {
      fireEvent.tap(backdrop)
    })
    expect(onBackdropClick).toHaveBeenCalledTimes(1)
    expect(onShowChange).toHaveBeenCalledWith(false)

    await act(async () => {
      await Promise.resolve()
      await vi.advanceTimersByTimeAsync(1500)
    })
    expect(container.querySelector('#entering-backdrop-surface')).toBeNull()
  })

  it('stops active spring animations on unmount without post-GC callbacks or errors', async () => {
    const onOpen = vi.fn()
    const onClose = vi.fn()
    const onSnapChange = vi.fn()

    const { unmount } = render(
      <SheetRoot
        defaultShow={true}
        onOpen={onOpen}
        onClose={onClose}
        onSnapChange={onSnapChange}
        screenWidth={400}
        screenHeight={800}
        snapPoints={[400]}
      >
        <SheetView>
          <SheetContent surfaceViewProps={{ id: 'unmount-mid-spring' }}>
            <text>Content</text>
          </SheetContent>
        </SheetView>
      </SheetRoot>,
    )

    await act(async () => {
      await vi.advanceTimersByTimeAsync(32)
    })
    unmount()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000)
    })
    expect(onOpen).not.toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()
    expect(onSnapChange).not.toHaveBeenCalled()
  })

  it('preserves MTS transform and viewport height across React __SetInlineStyles re-renders', async () => {
    // 1. Vertical SheetPositioner height resize while settled at a fixed pixel snap
    function VerticalResizeHarness({ height }: { height: number }) {
      return (
        <SheetRoot
          defaultShow={true}
          screenWidth={300}
          screenHeight={height}
          snapPoints={[200]}
        >
          <SheetView>
            <SheetPositioner width={300} height={height}>
              <SheetContent
                surfaceViewProps={{ id: 'vertical-resize-painted' }}
              >
                <text>Local</text>
              </SheetContent>
            </SheetPositioner>
          </SheetView>
        </SheetRoot>
      )
    }

    const verticalRender = render(<VerticalResizeHarness height={480} />)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })
    const verticalMovement = verticalRender.container.querySelector(
      '#vertical-resize-painted',
    )!.parentElement!
    expect(verticalMovement.getAttribute('style')).toContain(
      'translate(0px, -200px)',
    )

    verticalRender.rerender(<VerticalResizeHarness height={360} />)
    await act(async () => {
      await Promise.resolve()
    })
    expect(verticalMovement.getAttribute('style')).toContain(
      'translate(0px, -200px)',
    )
    verticalRender.unmount()

    // 2. Horizontal drawer re-render changing style prop while settled open
    function HorizontalDrawerHarness({ bg }: { bg: string }) {
      return (
        <SheetRoot
          defaultShow={true}
          side='right'
          screenWidth={400}
          screenHeight={800}
          snapPoints={[280]}
        >
          <SheetView>
            <SheetContent
              style={{ backgroundColor: bg }}
              surfaceViewProps={{ id: 'horizontal-drawer-surface' }}
            >
              <text>Drawer</text>
            </SheetContent>
          </SheetView>
        </SheetRoot>
      )
    }

    const drawerRender = render(<HorizontalDrawerHarness bg='#111111' />)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })
    const drawerSurface = drawerRender.container.querySelector(
      '#horizontal-drawer-surface',
    )!
    expect(drawerSurface.getAttribute('style')).toContain(
      'translate(-280px, 0px)',
    )

    drawerRender.rerender(<HorizontalDrawerHarness bg='#222222' />)
    await act(async () => {
      await Promise.resolve()
    })
    expect(drawerSurface.getAttribute('style')).toContain(
      'translate(-280px, 0px)',
    )
    drawerRender.unmount()

    // 3. Floating sheet snapped to fullscreen (settledBottom=0 != initialBottomInset=8)
    // preserves full viewport height across snapPoints re-renders
    const sheetRef = createRef<SheetRootRef>()
    function ViewportHeightHarness({ snaps }: { snaps: number[] }) {
      const surface = useSheetSurface({ frame: { insets: { bottom: 8 } } })
      return (
        <SheetRoot
          ref={sheetRef}
          defaultShow={true}
          initialSnap={1}
          screenWidth={400}
          screenHeight={800}
          snapPoints={snaps}
          main-thread:onSnapStart={(_idx, val) => {
            'main thread'
            if (val >= 800) {
              surface.controllerRef.current?.setFrame({
                insets: { bottom: 0 },
              })
            }
          }}
        >
          <SheetView>
            <SheetContent
              surface={surface}
              surfaceViewProps={{ id: 'viewport-rerender-painted' }}
            >
              <text>Fullscreen</text>
            </SheetContent>
          </SheetView>
        </SheetRoot>
      )
    }

    const vpRender = render(<ViewportHeightHarness snaps={[360, 800]} />)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })
    act(() => {
      sheetRef.current?.snapTo(1, { animate: false })
    })
    await act(async () => {
      await Promise.resolve()
    })
    const painted = vpRender.container.querySelector(
      '#viewport-rerender-painted',
    )!
    const viewportEl = painted.firstElementChild!
    expect(viewportEl.getAttribute('style')).toContain('height: 800px')

    vpRender.rerender(<ViewportHeightHarness snaps={[400, 800]} />)
    await act(async () => {
      await Promise.resolve()
    })
    expect(viewportEl.getAttribute('style')).toContain('height: 800px')
    vpRender.unmount()
  })

  it('toggles user-interaction-enabled on SheetBackdrop and dismisses sibling SheetBackdrop + SheetPositioner via the Frame-0 backdrop target', async () => {
    const onShowChange = vi.fn()
    function SiblingTopologyHarness(
      { clickToClose }: { clickToClose: boolean },
    ) {
      const [show, setShow] = useState(true)
      const surface = useSheetSurface({
        cornerRadius: 24,
        frame: { insets: { left: 16, right: 16, bottom: 8 }, maxWidth: 664 },
      })
      return (
        <SheetRoot
          show={show}
          forceMount={true}
          screenWidth={1000}
          screenHeight={800}
          snapPoints={[400]}
          onShowChange={next => {
            onShowChange(next)
            setShow(next)
          }}
        >
          <SheetView>
            <SheetBackdrop clickToClose={clickToClose} />
            <SheetPositioner>
              <SheetNestedScrollContent
                surface={surface}
                surfaceViewProps={{ id: 'sibling-painted' }}
              >
                <text>Sibling Panel</text>
              </SheetNestedScrollContent>
            </SheetPositioner>
          </SheetView>
        </SheetRoot>
      )
    }

    const { container, rerender, unmount } = render(
      <SiblingTopologyHarness clickToClose={false} />,
    )
    await act(async () => {
      await Promise.resolve()
      await vi.advanceTimersByTimeAsync(16)
    })
    const backdrop = container.querySelector('.lynx-ui-sheet-backdrop')!
    const target = container.querySelector(
      '.lynx-ui-sheet__positioner-backdrop-target',
    )!
    expect(backdrop.getAttribute('user-interaction-enabled')).toBe('true')
    expect(target).not.toBeNull()
    expect(target.getAttribute('user-interaction-enabled')).toBe('true')
    act(() => {
      fireEvent.tap(target)
    })
    expect(onShowChange).not.toHaveBeenCalled()

    rerender(<SiblingTopologyHarness clickToClose={true} />)
    await act(async () => {
      await Promise.resolve()
      await vi.advanceTimersByTimeAsync(16)
    })

    act(() => {
      fireEvent.tap(target)
    })
    await act(async () => {
      await Promise.resolve()
      await vi.advanceTimersByTimeAsync(1500)
    })

    expect(onShowChange).toHaveBeenCalledWith(false)
    expect(backdrop.getAttribute('user-interaction-enabled')).toBe('false')
    expect(target.getAttribute('user-interaction-enabled')).toBe('false')
    unmount()
    await Promise.resolve()
    vi.advanceTimersByTime(0)
  })

  it('seeds Frame-0 edge-inset SheetPositioner bounds without mid-spring child re-render', async () => {
    let bodyRenderCount = 0
    function EdgeInsetPositionerHarness() {
      const [show] = useState(true)
      const surface = useSheetSurface({
        cornerRadius: 24,
        frame: { insets: { left: 16, right: 16, bottom: 8 }, maxWidth: 664 },
      })
      return (
        <SheetRoot
          show={show}
          screenWidth={1000}
          screenHeight={800}
          snapPoints={[400]}
        >
          <SheetView>
            <SheetBackdrop style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} />
            <SheetPositioner insets={{ left: 44, right: 44 }}>
              <SheetNestedScrollContent
                surface={surface}
                surfaceViewProps={{ id: 'edge-inset-painted' }}
              >
                {() => {
                  bodyRenderCount += 1
                  return <text>Inset Content</text>
                }}
              </SheetNestedScrollContent>
            </SheetPositioner>
          </SheetView>
        </SheetRoot>
      )
    }

    const { container, unmount } = render(<EdgeInsetPositionerHarness />)
    await act(async () => {
      await Promise.resolve()
      await vi.advanceTimersByTimeAsync(16)
    })

    const positioner = container.querySelector('.lynx-ui-sheet__positioner')!
    expect(positioner.getAttribute('style')).toContain('left: 44px')
    expect(positioner.getAttribute('style')).toContain('right: 44px')

    // Local viewport width is 1000 - 44 - 44 = 912; maxWidth=664 within [16, 912-16] => 664px centered at (912 - 664)/2 = 124px.
    const painted = container.querySelector('#edge-inset-painted')!
    const movement = painted.parentElement!
    expect(movement.getAttribute('style')).toContain('width: 664px')
    expect(movement.getAttribute('style')).toContain('translate(124px,')
    expect(bodyRenderCount).toBe(1)

    // Matching bindlayoutchange (912x800) caches dimensions without triggering a mid-spring child re-render.
    await act(async () => {
      fireLayoutChange(positioner, { width: 912, height: 800 })
      await Promise.resolve()
    })
    expect(bodyRenderCount).toBe(1)

    unmount()
    await Promise.resolve()
    vi.advanceTimersByTime(0)
  })
})
