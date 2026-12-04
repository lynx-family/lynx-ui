// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  runOnBackground,
  runOnMainThread,
  useMainThreadRef,
} from '@lynx-js/react'
import type { MainThreadRef } from '@lynx-js/react'

import type { GestureKind, StateManager } from '@lynx-js/gesture-runtime'
import type { MotionValue } from '@lynx-js/motion/mini'
import { renderHook } from '@lynx-js/react/testing-library'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Mock } from 'vitest'

import type { ActiveSheetScrollGesture } from '../context'
import type {
  SheetGestureConfig,
  SheetGestureRelations,
  SheetScrollHandoff,
  SheetSide,
} from '../types'
import { setupSheetScrollGestureRelations } from './gestureRelations'
import type { ScrollBoundaryInfo } from './gestureRelations'
import {
  useSheetNativeScrollGesture,
  useSheetPanGesture,
} from './useSheetGestures'

const runtime = vi.hoisted(() => {
  interface GestureCallbackEvent {
    params: {
      pageX: number
      pageY: number
      isAtStart?: boolean | number
      isAtEnd?: boolean | number
      scrollX?: number
      scrollY?: number
    }
    currentTarget?: unknown
  }

  type GestureCallback = (
    event: GestureCallbackEvent,
    manager: StateManager,
  ) => void

  let nextGestureId = 1

  class Gesture {
    id = nextGestureId++
    execId = 0
    callbacks: Record<string, GestureCallback | undefined> = {}
    waitFor: unknown[] = []
    continueWith: unknown[] = []
    simultaneousWith: unknown[] = []
    enabled() {
      return this
    }
    minDistance() {
      return this
    }
    updateConfig() {
      return this
    }
    onBegin(fn: GestureCallback) {
      this.callbacks.begin = fn
      return this
    }
    onUpdate(fn: GestureCallback) {
      this.callbacks.update = fn
      return this
    }
    onEnd(fn: GestureCallback) {
      this.callbacks.end = fn
      return this
    }
    onTouchesDown(fn: GestureCallback) {
      this.callbacks.down = fn
      return this
    }
    onTouchesMove(fn: GestureCallback) {
      this.callbacks.move = fn
      return this
    }
    onTouchesUp(fn: GestureCallback) {
      this.callbacks.up = fn
      return this
    }
    onTouchesCancel(fn: GestureCallback) {
      this.callbacks.cancel = fn
      return this
    }
    externalWaitFor = (g: unknown) => {
      this.waitFor.push(g)
      return this
    }
    externalContinueWith = (g: unknown) => {
      this.continueWith.push(g)
      return this
    }
    externalSimultaneous = (g: unknown) => {
      this.simultaneousWith.push(g)
      return this
    }
  }

  return { Gesture }
})

vi.mock('@lynx-js/gesture-runtime', async () => {
  const { useRef } = await import('@lynx-js/react')
  return {
    NativeGesture: runtime.Gesture,
    PanGesture: runtime.Gesture,
    useGesture: (Ctor: typeof runtime.Gesture = runtime.Gesture) => {
      const ref = useRef<InstanceType<typeof runtime.Gesture> | null>(null)
      if (!ref.current) {
        ref.current = new Ctor()
      }
      return ref.current
    },
  }
})

type GesturePhase = 'down' | 'begin' | 'update' | 'end' | 'up' | 'cancel'

interface TestManager {
  id: number
  consumeGesture: Mock<(value: boolean) => void>
  fail: Mock<() => void>
  end: Mock<() => void>
}

interface ScrollQuerySpec {
  kind: 'deferred' | 'immediate'
  id: number
  info?: ScrollBoundaryInfo
}

interface DeferredScrollQuery extends ScrollQuerySpec {
  kind: 'deferred'
  invoke: Mock<(method: string) => void>
  resolve: (info: ScrollBoundaryInfo) => Promise<void>
}

interface TestGestureEvent {
  params: {
    pageX: number
    pageY: number
    isAtStart?: boolean | number
    isAtEnd?: boolean | number
    scrollX?: number
    scrollY?: number
  }
  query?: ScrollQuerySpec
  emptyTarget?: boolean
}

interface ActiveScrollSnapshot {
  atStart?: boolean
  atEnd?: boolean
  consuming?: boolean
  revision?: number
}

interface InitialScrollState {
  manager?: TestManager
  atStart?: boolean
  atEnd?: boolean
  consuming?: boolean
}

interface PanOverrides {
  side?: SheetSide
  enableRTL?: boolean
  dragDisabled?: boolean
  rubberBand?: boolean | number | { coeff?: number, max?: number }
  enableDragToClose?: boolean
  dismissThreshold?: number
  flingEnabled?: boolean
  flingDeceleration?: number
  flingMinVelocity?: number
  gestureConfig?: SheetGestureConfig
  gestureRelations?: SheetGestureRelations
  scrollHandoff?: SheetScrollHandoff
  viewportSize?: number
  sheetSize?: number
  activeScroll?: InitialScrollState | null
  onDragRebaseMT?: Mock<() => void>
  canSettleHandoff?: boolean
}

interface CoordinatorOverrides extends PanOverrides {
  resolvedSide?: 'top' | 'bottom' | 'left' | 'right'
  minDistance?: number
  linkScrollEndToFinishTouch?: boolean
}

interface NativeOptions {
  sheetGesture?: object
  resolvedSide?: 'top' | 'bottom' | 'left' | 'right'
  minDistance?: number
  initialPosition?: number
  offsets?: number[]
  onScrollEndMT?: Mock<(cancelled: boolean) => void>
}

let nextManagerId = 1
const managerRegistry = new Map<number, TestManager>()

let nextQueryId = 1
const queryInvokeRegistry = new Map<number, Mock<(method: string) => void>>()

afterEach(() => {
  managerRegistry.clear()
  queryInvokeRegistry.clear()
})

function notifyManagerCall(
  id: number,
  method: 'consumeGesture' | 'fail' | 'end',
  value?: boolean,
) {
  const manager = managerRegistry.get(id)
  if (!manager) return
  if (method === 'consumeGesture') {
    manager.consumeGesture(Boolean(value))
  } else if (method === 'fail') {
    manager.fail()
  } else {
    manager.end()
  }
}

function notifyQueryInvoke(id: number, method: string) {
  queryInvokeRegistry.get(id)?.(method)
}

function makeManager(): TestManager {
  const id = nextManagerId++
  const consumeGesture: Mock<(value: boolean) => void> = vi.fn()
  const fail: Mock<() => void> = vi.fn()
  const end: Mock<() => void> = vi.fn()
  const manager: TestManager = { id, consumeGesture, fail, end }
  managerRegistry.set(id, manager)
  return manager
}

function event(pageY: number, pageX = 0): TestGestureEvent {
  return { params: { pageX, pageY } }
}

function resolvedQuery(info: ScrollBoundaryInfo): ScrollQuerySpec {
  const id = nextQueryId++
  return { kind: 'immediate', id, info }
}

function down(
  pageY: number,
  query: ScrollQuerySpec,
  atStart?: boolean,
): TestGestureEvent {
  return {
    params: {
      pageX: 0,
      pageY,
      ...(atStart === undefined ? {} : { isAtStart: atStart }),
    },
    query,
  }
}

function ensureMTManager(
  mapRef: MainThreadRef<Record<number, StateManager>>,
  managerId: number,
  onCallMT: (
    id: number,
    method: 'consumeGesture' | 'fail' | 'end',
    value?: boolean,
  ) => void,
): StateManager {
  'main thread'
  const existing = mapRef.current[managerId]
  if (existing) return existing
  const created = {
    consumeGesture: (shouldConsume: boolean) => {
      onCallMT(managerId, 'consumeGesture', shouldConsume)
    },
    fail: () => {
      onCallMT(managerId, 'fail')
    },
    end: () => {
      onCallMT(managerId, 'end')
    },
    active: () => undefined,
    interceptGesture: () => undefined,
  } as unknown as StateManager
  mapRef.current[managerId] = created
  return created
}

function buildMTEvent(
  ev: TestGestureEvent,
  pendingQueriesMTRef: MainThreadRef<
    Record<number, (info: ScrollBoundaryInfo) => void>
  >,
  onQueryInvokeMT: (id: number, method: string) => void,
) {
  'main thread'
  let currentTarget: unknown
  if (ev.emptyTarget) {
    currentTarget = {}
  } else if (ev.query) {
    const querySpec = ev.query
    currentTarget = {
      invoke: (method: string) => {
        onQueryInvokeMT(querySpec.id, method)
        return {
          then(onFulfilled: (info: ScrollBoundaryInfo) => void) {
            pendingQueriesMTRef.current[querySpec.id] = onFulfilled
            return {
              catch() {
                return undefined
              },
            }
          },
        }
      },
    }
  }
  return {
    params: ev.params,
    currentTarget,
  }
}

function flushImmediateQueryMT(
  ev: TestGestureEvent,
  pendingQueriesMTRef: MainThreadRef<
    Record<number, (info: ScrollBoundaryInfo) => void>
  >,
) {
  'main thread'
  if (ev.query?.kind === 'immediate' && ev.query.info !== undefined) {
    const cb = pendingQueriesMTRef.current[ev.query.id]
    if (cb) {
      delete pendingQueriesMTRef.current[ev.query.id]
      cb(ev.query.info)
    }
  }
}

function createGestureDriver(
  driveMT: (
    phase: GesturePhase,
    ev: TestGestureEvent,
    managerId: number,
  ) => void,
  resolveQueryMT: (queryId: number, info: ScrollBoundaryInfo) => void,
) {
  return {
    down: (ev: TestGestureEvent, manager: TestManager) =>
      runOnMainThread(driveMT)('down', ev, manager.id),
    begin: (ev: TestGestureEvent, manager: TestManager) =>
      runOnMainThread(driveMT)('begin', ev, manager.id),
    update: (ev: TestGestureEvent, manager: TestManager) =>
      runOnMainThread(driveMT)('update', ev, manager.id),
    end: (ev: TestGestureEvent, manager: TestManager) =>
      runOnMainThread(driveMT)('end', ev, manager.id),
    up: (ev: TestGestureEvent, manager: TestManager) =>
      runOnMainThread(driveMT)('up', ev, manager.id),
    cancel: (ev: TestGestureEvent, manager: TestManager) =>
      runOnMainThread(driveMT)('cancel', ev, manager.id),
    phase: (phase: GesturePhase, ev: TestGestureEvent, manager: TestManager) =>
      runOnMainThread(driveMT)(phase, ev, manager.id),
    deferred: (): DeferredScrollQuery => {
      const id = nextQueryId++
      const invoke: Mock<(method: string) => void> = vi.fn()
      queryInvokeRegistry.set(id, invoke)
      return {
        kind: 'deferred',
        id,
        invoke,
        resolve: async (info: ScrollBoundaryInfo) => {
          await runOnMainThread(resolveQueryMT)(id, info)
        },
      }
    },
  }
}

async function makePan(offsets = [450, 900], overrides: PanOverrides = {}) {
  const onGestureStartMT: Mock<() => void> = vi.fn()
  const onGestureEndMT: Mock<() => void> = vi.fn()
  const onDragStartMT: Mock<() => void> = vi.fn()
  const onDragRebaseSpy: Mock<() => void> = overrides.onDragRebaseMT ?? vi.fn()
  const hasDragRebase = overrides.onDragRebaseMT !== undefined
  const onDragEndSnapMT: Mock<(index: number) => void> = vi.fn()
  const onDragEndCloseMT: Mock<() => void> = vi.fn()
  const onReleaseAtMaxMT: Mock<(index: number) => void> = vi.fn()
  const updateVelocity: Mock<(value: number) => void> = vi.fn()

  const defaultScrollState: InitialScrollState = { atStart: true }
  const initialScroll = overrides.activeScroll === undefined
    ? defaultScrollState
    : overrides.activeScroll
  const scrollManager = initialScroll?.manager ?? makeManager()
  const hasInitialScroll = initialScroll !== null
  const initialScrollManagerId = scrollManager.id
  const initialAtStart = initialScroll?.atStart
  const initialAtEnd = initialScroll?.atEnd
  const initialConsuming = initialScroll?.consuming
  const hasCanSettleHandoff = overrides.canSettleHandoff !== undefined
  const initialCanSettle = overrides.canSettleHandoff ?? true
  const initialOffsets = [...offsets]
  const viewportSize = overrides.viewportSize ?? 1000
  const sheetSize = overrides.sheetSize ?? 900

  const { result } = renderHook(() => {
    const activeScrollMTRef = useMainThreadRef<ActiveSheetScrollGesture | null>(
      null,
    )
    const yRef = useMainThreadRef<MotionValue<number>>(
      null as unknown as MotionValue<number>,
    )
    const positionMTRef = useMainThreadRef<number>(450)
    const velocityMTRef = useMainThreadRef<number>(0)
    const jumpOnDragStartMTRef = useMainThreadRef<number | null>(null)
    const sheetSizeMTRef = useMainThreadRef<number>(sheetSize)
    const offsetsMTRef = useMainThreadRef<number[]>(initialOffsets)
    const canSettleMTRef = useMainThreadRef<boolean>(initialCanSettle)
    const mtManagersMTRef = useMainThreadRef<Record<number, StateManager>>({})
    const pendingQueriesMTRef = useMainThreadRef<
      Record<number, (info: ScrollBoundaryInfo) => void>
    >({})

    const forwardManagerCallMT = (
      id: number,
      method: 'consumeGesture' | 'fail' | 'end',
      value?: boolean,
    ) => {
      'main thread'
      void runOnBackground(notifyManagerCall)(id, method, value)
    }

    const forwardQueryInvokeMT = (id: number, method: string) => {
      'main thread'
      void runOnBackground(notifyQueryInvoke)(id, method)
    }

    const forwardUpdateVelocityMT = (value: number) => {
      'main thread'
      void runOnBackground(updateVelocity)(value)
    }

    const getResolvedSnapOffsets = () => {
      'main thread'
      return offsetsMTRef.current
    }
    const handleGestureStartMT = () => {
      'main thread'
      void runOnBackground(onGestureStartMT)()
    }
    const handleGestureEndMT = () => {
      'main thread'
      void runOnBackground(onGestureEndMT)()
    }
    const handleDragStartMT = () => {
      'main thread'
      if (jumpOnDragStartMTRef.current !== null) {
        positionMTRef.current = jumpOnDragStartMTRef.current
      }
      void runOnBackground(onDragStartMT)()
    }
    const handleDragRebaseMT = () => {
      'main thread'
      void runOnBackground(onDragRebaseSpy)()
    }
    const handleDragEndSnapMT = (index: number) => {
      'main thread'
      void runOnBackground(onDragEndSnapMT)(index)
    }
    const handleDragEndCloseMT = () => {
      'main thread'
      void runOnBackground(onDragEndCloseMT)()
    }
    const handleReleaseAtMaxMT = (index: number) => {
      'main thread'
      void runOnBackground(onReleaseAtMaxMT)(index)
    }
    const handleCanSettleHandoffMT = () => {
      'main thread'
      return canSettleMTRef.current
    }

    const panHook = useSheetPanGesture({
      side: overrides.side,
      enableRTL: overrides.enableRTL,
      dragDisabled: overrides.dragDisabled,
      rubberBand: overrides.rubberBand ?? false,
      enableDragToClose: overrides.enableDragToClose,
      dismissThreshold: overrides.dismissThreshold,
      flingEnabled: overrides.flingEnabled,
      flingDeceleration: overrides.flingDeceleration,
      flingMinVelocity: overrides.flingMinVelocity,
      gestureConfig: overrides.gestureConfig,
      gestureRelations: overrides.gestureRelations,
      scrollHandoff: overrides.scrollHandoff,
      activeScrollMTRef,
      yRef,
      viewportSize,
      sheetSizeMTRef,
      getResolvedSnapOffsets,
      onGestureStartMT: handleGestureStartMT,
      onGestureEndMT: handleGestureEndMT,
      onDragStartMT: handleDragStartMT,
      onDragRebaseMT: hasDragRebase ? handleDragRebaseMT : undefined,
      onDragEndSnapMT: handleDragEndSnapMT,
      onDragEndCloseMT: handleDragEndCloseMT,
      onReleaseAtMaxMT: handleReleaseAtMaxMT,
      canSettleHandoffMT: hasCanSettleHandoff
        ? handleCanSettleHandoffMT
        : undefined,
    })

    const rawGesture = panHook.gesture as unknown as InstanceType<
      typeof runtime.Gesture
    >
    const panDownMT = rawGesture.callbacks.down
    const panBeginMT = rawGesture.callbacks.begin
    const panUpdateMT = rawGesture.callbacks.update
    const panEndMT = rawGesture.callbacks.end
    const panUpMT = rawGesture.callbacks.up
    const panCancelMT = rawGesture.callbacks.cancel

    const initMT = () => {
      'main thread'
      yRef.current = {
        get: () => positionMTRef.current,
        set: (next: number) => {
          positionMTRef.current = next
        },
        getVelocity: () => velocityMTRef.current,
        updateVelocity: (next: number) => {
          velocityMTRef.current = next
          forwardUpdateVelocityMT(next)
        },
      } as unknown as MotionValue<number>
      if (hasInitialScroll) {
        activeScrollMTRef.current = {
          manager: ensureMTManager(
            mtManagersMTRef,
            initialScrollManagerId,
            forwardManagerCallMT,
          ),
          ...(initialAtStart === undefined ? {} : { atStart: initialAtStart }),
          ...(initialAtEnd === undefined ? {} : { atEnd: initialAtEnd }),
          ...(initialConsuming === undefined
            ? {}
            : { consuming: initialConsuming }),
        }
      } else {
        activeScrollMTRef.current = null
      }
    }

    const drivePanMT = (
      phase: GesturePhase,
      ev: TestGestureEvent,
      managerId: number,
    ) => {
      'main thread'
      const mtManager = ensureMTManager(
        mtManagersMTRef,
        managerId,
        forwardManagerCallMT,
      )
      const mtEvent = buildMTEvent(
        ev,
        pendingQueriesMTRef,
        forwardQueryInvokeMT,
      )
      if (phase === 'down') panDownMT?.(mtEvent, mtManager)
      else if (phase === 'begin') panBeginMT?.(mtEvent, mtManager)
      else if (phase === 'update') panUpdateMT?.(mtEvent, mtManager)
      else if (phase === 'end') panEndMT?.(mtEvent, mtManager)
      else if (phase === 'up') panUpMT?.(mtEvent, mtManager)
      else if (phase === 'cancel') panCancelMT?.(mtEvent, mtManager)
      flushImmediateQueryMT(ev, pendingQueriesMTRef)
    }

    const resolveQueryMT = (queryId: number, info: ScrollBoundaryInfo) => {
      'main thread'
      const cb = pendingQueriesMTRef.current[queryId]
      if (cb) {
        delete pendingQueriesMTRef.current[queryId]
        cb(info)
      }
    }

    const getPositionMT = () => {
      'main thread'
      return positionMTRef.current
    }
    const setPositionMT = (value: number) => {
      'main thread'
      positionMTRef.current = value
    }
    const setVelocityMT = (value: number) => {
      'main thread'
      velocityMTRef.current = value
    }
    const setJumpOnDragStartMT = (value: number | null) => {
      'main thread'
      jumpOnDragStartMTRef.current = value
    }
    const setOffsetsMT = (nextOffsets: number[]) => {
      'main thread'
      offsetsMTRef.current = nextOffsets
    }
    const setCanSettleHandoffMT = (value: boolean) => {
      'main thread'
      canSettleMTRef.current = value
    }
    const getActiveScrollMT = (): ActiveScrollSnapshot | null => {
      'main thread'
      const current = activeScrollMTRef.current
      if (!current) return null
      return {
        atStart: current.atStart,
        atEnd: current.atEnd,
        consuming: current.consuming,
        revision: current.revision,
      }
    }
    const patchActiveScrollMT = (patch: {
      atStart?: boolean
      atEnd?: boolean
      consuming?: boolean
    }) => {
      'main thread'
      const current = activeScrollMTRef.current
      if (!current) return
      if ('atStart' in patch) current.atStart = patch.atStart
      if ('atEnd' in patch) current.atEnd = patch.atEnd
      if ('consuming' in patch) current.consuming = patch.consuming
      activeScrollMTRef.current = current
    }

    return {
      initMT,
      drivePanMT,
      resolveQueryMT,
      getPositionMT,
      setPositionMT,
      setVelocityMT,
      setJumpOnDragStartMT,
      setOffsetsMT,
      setCanSettleHandoffMT,
      getActiveScrollMT,
      patchActiveScrollMT,
    }
  })

  const hook = result.current!
  await runOnMainThread(hook.initMT)()

  return {
    gesture: createGestureDriver(hook.drivePanMT, hook.resolveQueryMT),
    motion: {
      get: () => runOnMainThread(hook.getPositionMT)(),
      set: (value: number) => runOnMainThread(hook.setPositionMT)(value),
      setVelocity: (value: number) =>
        runOnMainThread(hook.setVelocityMT)(value),
      setJumpOnDragStart: (value: number | null) =>
        runOnMainThread(hook.setJumpOnDragStartMT)(value),
      updateVelocity,
    },
    options: {
      onGestureStartMT,
      onGestureEndMT,
      onDragStartMT,
      onDragRebaseMT: onDragRebaseSpy,
      onDragEndSnapMT,
      onDragEndCloseMT,
      onReleaseAtMaxMT,
    },
    scrollManager,
    getActiveScroll: () => runOnMainThread(hook.getActiveScrollMT)(),
    patchActiveScroll: (patch: {
      atStart?: boolean
      atEnd?: boolean
      consuming?: boolean
    }) => runOnMainThread(hook.patchActiveScrollMT)(patch),
    setOffsets: (nextOffsets: number[]) =>
      runOnMainThread(hook.setOffsetsMT)(nextOffsets),
    setCanSettleHandoff: (value: boolean) =>
      runOnMainThread(hook.setCanSettleHandoffMT)(value),
  }
}

async function makeNative(options: NativeOptions = {}) {
  const onScrollEndSpy: Mock<(cancelled: boolean) => void> =
    options.onScrollEndMT ?? vi.fn()
  const resolvedSide = options.resolvedSide ?? 'bottom'
  const minDistance = options.minDistance
  const initialPosition = options.initialPosition ?? 900
  const initialOffsets = options.offsets ?? [450, 900]
  const sheetGesture = (options.sheetGesture ?? {}) as GestureKind

  const { result } = renderHook(() => {
    const activeScrollMTRef = useMainThreadRef<ActiveSheetScrollGesture | null>(
      null,
    )
    const positionRef = useMainThreadRef<MotionValue<number>>(
      null as unknown as MotionValue<number>,
    )
    const positionMTRef = useMainThreadRef<number>(initialPosition)
    const sheetDraggingMTRef = useMainThreadRef<boolean>(false)
    const offsetsMTRef = useMainThreadRef<number[]>(initialOffsets)
    const mtManagersMTRef = useMainThreadRef<Record<number, StateManager>>({})
    const pendingQueriesMTRef = useMainThreadRef<
      Record<number, (info: ScrollBoundaryInfo) => void>
    >({})

    const forwardManagerCallMT = (
      id: number,
      method: 'consumeGesture' | 'fail' | 'end',
      value?: boolean,
    ) => {
      'main thread'
      void runOnBackground(notifyManagerCall)(id, method, value)
    }

    const forwardQueryInvokeMT = (id: number, method: string) => {
      'main thread'
      void runOnBackground(notifyQueryInvoke)(id, method)
    }

    const getResolvedSnapOffsets = () => {
      'main thread'
      return offsetsMTRef.current
    }

    const handleScrollEndMT = (cancelled: boolean) => {
      'main thread'
      void runOnBackground(onScrollEndSpy)(cancelled)
    }

    const scrollGesture = useSheetNativeScrollGesture({
      sheetGesture,
      activeScrollMTRef,
      resolvedSide,
      minDistance,
      position: positionRef,
      sheetDraggingMTRef,
      getResolvedSnapOffsets,
      onScrollEndMT: handleScrollEndMT,
    }) as unknown as InstanceType<typeof runtime.Gesture>

    const scrollDownMT = scrollGesture.callbacks.down
    const scrollBeginMT = scrollGesture.callbacks.begin
    const scrollUpdateMT = scrollGesture.callbacks.update
    const scrollEndMT = scrollGesture.callbacks.end
    const scrollUpMT = scrollGesture.callbacks.up
    const scrollCancelMT = scrollGesture.callbacks.cancel

    const initMT = () => {
      'main thread'
      positionRef.current = {
        get: () => positionMTRef.current,
        set: (next: number) => {
          positionMTRef.current = next
        },
        getVelocity: () => 0,
        updateVelocity: () => undefined,
      } as unknown as MotionValue<number>
    }

    const driveScrollMT = (
      phase: GesturePhase,
      ev: TestGestureEvent,
      managerId: number,
    ) => {
      'main thread'
      const mtManager = ensureMTManager(
        mtManagersMTRef,
        managerId,
        forwardManagerCallMT,
      )
      const mtEvent = buildMTEvent(
        ev,
        pendingQueriesMTRef,
        forwardQueryInvokeMT,
      )
      if (phase === 'down') scrollDownMT?.(mtEvent, mtManager)
      else if (phase === 'begin') scrollBeginMT?.(mtEvent, mtManager)
      else if (phase === 'update') scrollUpdateMT?.(mtEvent, mtManager)
      else if (phase === 'end') scrollEndMT?.(mtEvent, mtManager)
      else if (phase === 'up') scrollUpMT?.(mtEvent, mtManager)
      else if (phase === 'cancel') scrollCancelMT?.(mtEvent, mtManager)
      flushImmediateQueryMT(ev, pendingQueriesMTRef)
    }

    const resolveQueryMT = (queryId: number, info: ScrollBoundaryInfo) => {
      'main thread'
      const cb = pendingQueriesMTRef.current[queryId]
      if (cb) {
        delete pendingQueriesMTRef.current[queryId]
        cb(info)
      }
    }

    const getActiveScrollMT = (): ActiveScrollSnapshot | null => {
      'main thread'
      const current = activeScrollMTRef.current
      if (!current) return null
      return {
        atStart: current.atStart,
        atEnd: current.atEnd,
        consuming: current.consuming,
        revision: current.revision,
      }
    }

    return {
      initMT,
      driveScrollMT,
      resolveQueryMT,
      getActiveScrollMT,
    }
  })

  const hook = result.current!
  await runOnMainThread(hook.initMT)()

  return {
    gesture: createGestureDriver(hook.driveScrollMT, hook.resolveQueryMT),
    getActiveScroll: () => runOnMainThread(hook.getActiveScrollMT)(),
    onScrollEndMT: onScrollEndSpy,
  }
}

async function makeCoordinator(
  offsets = [450, 900],
  overrides: CoordinatorOverrides = {},
) {
  const onGestureStartMT: Mock<() => void> = vi.fn()
  const onGestureEndMT: Mock<() => void> = vi.fn()
  const onDragStartMT: Mock<() => void> = vi.fn()
  const onDragEndSnapMT: Mock<(index: number) => void> = vi.fn()
  const onDragEndCloseMT: Mock<() => void> = vi.fn()
  const onReleaseAtMaxMT: Mock<(index: number) => void> = vi.fn()
  const updateVelocity: Mock<(value: number) => void> = vi.fn()

  const defaultScrollState: InitialScrollState = { atStart: true }
  const initialScroll = overrides.activeScroll === undefined
    ? defaultScrollState
    : overrides.activeScroll
  const scrollManager = initialScroll?.manager ?? makeManager()
  const hasInitialScroll = initialScroll !== null
  const initialScrollManagerId = scrollManager.id
  const initialAtStart = initialScroll?.atStart
  const initialAtEnd = initialScroll?.atEnd
  const initialConsuming = initialScroll?.consuming
  const initialOffsets = [...offsets]
  const viewportSize = overrides.viewportSize ?? 1000
  const sheetSize = overrides.sheetSize ?? 900
  const resolvedSide = overrides.resolvedSide ?? 'bottom'
  const linkScrollEnd = overrides.linkScrollEndToFinishTouch ?? true

  const { result } = renderHook(() => {
    const activeScrollMTRef = useMainThreadRef<ActiveSheetScrollGesture | null>(
      null,
    )
    const yRef = useMainThreadRef<MotionValue<number>>(
      null as unknown as MotionValue<number>,
    )
    const positionMTRef = useMainThreadRef<number>(450)
    const velocityMTRef = useMainThreadRef<number>(0)
    const sheetSizeMTRef = useMainThreadRef<number>(sheetSize)
    const offsetsMTRef = useMainThreadRef<number[]>(initialOffsets)
    const mtManagersMTRef = useMainThreadRef<Record<number, StateManager>>({})
    const pendingQueriesMTRef = useMainThreadRef<
      Record<number, (info: ScrollBoundaryInfo) => void>
    >({})

    const forwardManagerCallMT = (
      id: number,
      method: 'consumeGesture' | 'fail' | 'end',
      value?: boolean,
    ) => {
      'main thread'
      void runOnBackground(notifyManagerCall)(id, method, value)
    }

    const forwardQueryInvokeMT = (id: number, method: string) => {
      'main thread'
      void runOnBackground(notifyQueryInvoke)(id, method)
    }

    const forwardUpdateVelocityMT = (value: number) => {
      'main thread'
      void runOnBackground(updateVelocity)(value)
    }

    const getResolvedSnapOffsets = () => {
      'main thread'
      return offsetsMTRef.current
    }
    const handleGestureStartMT = () => {
      'main thread'
      void runOnBackground(onGestureStartMT)()
    }
    const handleGestureEndMT = () => {
      'main thread'
      void runOnBackground(onGestureEndMT)()
    }
    const handleDragStartMT = () => {
      'main thread'
      void runOnBackground(onDragStartMT)()
    }
    const handleDragEndSnapMT = (index: number) => {
      'main thread'
      void runOnBackground(onDragEndSnapMT)(index)
    }
    const handleDragEndCloseMT = () => {
      'main thread'
      void runOnBackground(onDragEndCloseMT)()
    }
    const handleReleaseAtMaxMT = (index: number) => {
      'main thread'
      void runOnBackground(onReleaseAtMaxMT)(index)
    }

    const panHook = useSheetPanGesture({
      side: overrides.side,
      enableRTL: overrides.enableRTL,
      dragDisabled: overrides.dragDisabled,
      rubberBand: overrides.rubberBand ?? false,
      enableDragToClose: overrides.enableDragToClose,
      dismissThreshold: overrides.dismissThreshold,
      flingEnabled: overrides.flingEnabled,
      flingDeceleration: overrides.flingDeceleration,
      flingMinVelocity: overrides.flingMinVelocity,
      gestureConfig: overrides.gestureConfig,
      gestureRelations: overrides.gestureRelations,
      scrollHandoff: overrides.scrollHandoff,
      activeScrollMTRef,
      yRef,
      viewportSize,
      sheetSizeMTRef,
      getResolvedSnapOffsets,
      onGestureStartMT: handleGestureStartMT,
      onGestureEndMT: handleGestureEndMT,
      onDragStartMT: handleDragStartMT,
      onDragEndSnapMT: handleDragEndSnapMT,
      onDragEndCloseMT: handleDragEndCloseMT,
      onReleaseAtMaxMT: handleReleaseAtMaxMT,
    })

    const scrollGesture = useSheetNativeScrollGesture({
      sheetGesture: panHook.gesture,
      activeScrollMTRef,
      resolvedSide,
      scrollHandoff: overrides.scrollHandoff,
      minDistance: overrides.minDistance,
      position: yRef,
      sheetDraggingMTRef: panHook.sheetDraggingMTRef,
      getResolvedSnapOffsets,
      onScrollEndMT: linkScrollEnd ? panHook.finishTouchMT : undefined,
    }) as unknown as InstanceType<typeof runtime.Gesture>

    const rawPan = panHook.gesture as unknown as InstanceType<
      typeof runtime.Gesture
    >
    const panDownMT = rawPan.callbacks.down
    const panBeginMT = rawPan.callbacks.begin
    const panUpdateMT = rawPan.callbacks.update
    const panEndMT = rawPan.callbacks.end
    const panUpMT = rawPan.callbacks.up
    const panCancelMT = rawPan.callbacks.cancel

    const scrollDownMT = scrollGesture.callbacks.down
    const scrollBeginMT = scrollGesture.callbacks.begin
    const scrollUpdateMT = scrollGesture.callbacks.update
    const scrollEndMT = scrollGesture.callbacks.end
    const scrollUpMT = scrollGesture.callbacks.up
    const scrollCancelMT = scrollGesture.callbacks.cancel

    const initMT = () => {
      'main thread'
      yRef.current = {
        get: () => positionMTRef.current,
        set: (next: number) => {
          positionMTRef.current = next
        },
        getVelocity: () => velocityMTRef.current,
        updateVelocity: (next: number) => {
          velocityMTRef.current = next
          forwardUpdateVelocityMT(next)
        },
      } as unknown as MotionValue<number>
      if (hasInitialScroll) {
        activeScrollMTRef.current = {
          manager: ensureMTManager(
            mtManagersMTRef,
            initialScrollManagerId,
            forwardManagerCallMT,
          ),
          ...(initialAtStart === undefined ? {} : { atStart: initialAtStart }),
          ...(initialAtEnd === undefined ? {} : { atEnd: initialAtEnd }),
          ...(initialConsuming === undefined
            ? {}
            : { consuming: initialConsuming }),
        }
      } else {
        activeScrollMTRef.current = null
      }
    }

    const drivePanMT = (
      phase: GesturePhase,
      ev: TestGestureEvent,
      managerId: number,
    ) => {
      'main thread'
      const mtManager = ensureMTManager(
        mtManagersMTRef,
        managerId,
        forwardManagerCallMT,
      )
      const mtEvent = buildMTEvent(
        ev,
        pendingQueriesMTRef,
        forwardQueryInvokeMT,
      )
      if (phase === 'down') panDownMT?.(mtEvent, mtManager)
      else if (phase === 'begin') panBeginMT?.(mtEvent, mtManager)
      else if (phase === 'update') panUpdateMT?.(mtEvent, mtManager)
      else if (phase === 'end') panEndMT?.(mtEvent, mtManager)
      else if (phase === 'up') panUpMT?.(mtEvent, mtManager)
      else if (phase === 'cancel') panCancelMT?.(mtEvent, mtManager)
      flushImmediateQueryMT(ev, pendingQueriesMTRef)
    }

    const driveScrollMT = (
      phase: GesturePhase,
      ev: TestGestureEvent,
      managerId: number,
    ) => {
      'main thread'
      const mtManager = ensureMTManager(
        mtManagersMTRef,
        managerId,
        forwardManagerCallMT,
      )
      const mtEvent = buildMTEvent(
        ev,
        pendingQueriesMTRef,
        forwardQueryInvokeMT,
      )
      if (phase === 'down') scrollDownMT?.(mtEvent, mtManager)
      else if (phase === 'begin') scrollBeginMT?.(mtEvent, mtManager)
      else if (phase === 'update') scrollUpdateMT?.(mtEvent, mtManager)
      else if (phase === 'end') scrollEndMT?.(mtEvent, mtManager)
      else if (phase === 'up') scrollUpMT?.(mtEvent, mtManager)
      else if (phase === 'cancel') scrollCancelMT?.(mtEvent, mtManager)
      flushImmediateQueryMT(ev, pendingQueriesMTRef)
    }

    const resolveQueryMT = (queryId: number, info: ScrollBoundaryInfo) => {
      'main thread'
      const cb = pendingQueriesMTRef.current[queryId]
      if (cb) {
        delete pendingQueriesMTRef.current[queryId]
        cb(info)
      }
    }

    const getPositionMT = () => {
      'main thread'
      return positionMTRef.current
    }
    const setPositionMT = (value: number) => {
      'main thread'
      positionMTRef.current = value
    }
    const getActiveScrollMT = (): ActiveScrollSnapshot | null => {
      'main thread'
      const current = activeScrollMTRef.current
      if (!current) return null
      return {
        atStart: current.atStart,
        atEnd: current.atEnd,
        consuming: current.consuming,
        revision: current.revision,
      }
    }

    return {
      initMT,
      drivePanMT,
      driveScrollMT,
      resolveQueryMT,
      getPositionMT,
      setPositionMT,
      getActiveScrollMT,
    }
  })

  const hook = result.current!
  await runOnMainThread(hook.initMT)()

  return {
    pan: createGestureDriver(hook.drivePanMT, hook.resolveQueryMT),
    scroll: createGestureDriver(hook.driveScrollMT, hook.resolveQueryMT),
    motion: {
      get: () => runOnMainThread(hook.getPositionMT)(),
      set: (value: number) => runOnMainThread(hook.setPositionMT)(value),
      updateVelocity,
    },
    options: {
      onGestureStartMT,
      onGestureEndMT,
      onDragStartMT,
      onDragEndSnapMT,
      onDragEndCloseMT,
      onReleaseAtMaxMT,
    },
    scrollManager,
    getActiveScroll: () => runOnMainThread(hook.getActiveScrollMT)(),
  }
}

describe('native scroll coordination', () => {
  it('waits for touch-up to settle a snap after handing off at the maximum', async () => {
    const { gesture, motion, options } = await makePan()
    const manager = makeManager()
    await gesture.begin(event(500), manager)
    await gesture.update(event(0), manager)
    expect(await motion.get()).toBe(900)
    await gesture.update(event(-20), manager)
    await gesture.end(event(-20), manager)
    expect(options.onReleaseAtMaxMT).not.toHaveBeenCalled()
    await gesture.up(event(-20), manager)
    expect(options.onDragEndSnapMT).not.toHaveBeenCalled()
    expect(options.onReleaseAtMaxMT.mock.calls).toEqual([[1]])
  })

  it.each(['native-only', 'native-first', 'pan-first'] as const)(
    'settles the maximum snap once on release with %s touch delivery',
    async order => {
      const { pan, scroll, options } = await makeCoordinator()
      const manager = makeManager()
      await scroll.down(
        { params: { pageX: 0, pageY: 500, isAtStart: true } },
        manager,
      )
      await pan.begin(event(500), manager)
      await pan.update(event(0), manager)
      await pan.update(event(-20), manager)
      expect(options.onReleaseAtMaxMT).not.toHaveBeenCalled()
      if (order === 'pan-first') await pan.up(event(-20), manager)
      await scroll.up(event(-20), manager)
      if (order === 'native-first') await pan.up(event(-20), manager)
      expect(options.onReleaseAtMaxMT.mock.calls).toEqual([[1]])
    },
  )

  it('settles the final snap after reversing a maximum handoff', async () => {
    const { gesture, motion, options } = await makePan([450, 700, 900])
    const manager = makeManager()
    await gesture.begin(event(500), manager)
    await gesture.update(event(250), manager)
    expect(await motion.get()).toBe(700)
    await gesture.update(event(30), manager)
    await gesture.update(event(0), manager)
    expect(await motion.get()).toBe(900)
    expect(options.onReleaseAtMaxMT).not.toHaveBeenCalled()
    await gesture.update(event(200), manager)
    expect(await motion.get()).toBe(700)
    expect(options.onDragEndSnapMT).not.toHaveBeenCalled()
    await gesture.up(event(200), manager)
    expect(options.onReleaseAtMaxMT).not.toHaveBeenCalled()
    expect(options.onDragEndSnapMT.mock.calls).toEqual([[1]])
  })

  it('does not emit a max-snap release when the content alone moved', async () => {
    const { gesture, motion, options, patchActiveScroll } = await makePan()
    const manager = makeManager()
    await motion.set(900)
    await patchActiveScroll({ atStart: false })
    await gesture.begin(event(500), manager)
    await gesture.update(event(450), manager)
    await gesture.up(event(450), manager)
    expect(options.onReleaseAtMaxMT).not.toHaveBeenCalled()
  })

  it('settles a maximum handoff on touch cancellation only once', async () => {
    const { gesture, options } = await makePan()
    const manager = makeManager()
    await gesture.begin(event(500), manager)
    await gesture.update(event(0), manager)
    await gesture.update(event(-20), manager)
    await gesture.cancel(event(-20), manager)
    await gesture.up(event(-20), manager)
    expect(options.onReleaseAtMaxMT.mock.calls).toEqual([[1]])
  })

  it('does not repeat a native consumption command while the owner stays Sheet', async () => {
    const { gesture, scrollManager } = await makePan()
    const manager = makeManager()
    await gesture.begin(event(500), manager)
    await gesture.update(event(490), manager)
    await gesture.update(event(480), manager)
    await gesture.update(event(470), manager)
    expect(scrollManager.consumeGesture.mock.calls).toEqual([[false]])
  })

  it('interrupts settling before native content owns a new main-axis drag', async () => {
    const { gesture, motion, options, patchActiveScroll } = await makePan()
    const manager = makeManager()
    await motion.set(900)
    await patchActiveScroll({ atStart: false })
    await gesture.begin(event(100), manager)
    await gesture.update(event(120), manager)
    await gesture.update(event(140), manager)
    expect(options.onGestureStartMT).toHaveBeenCalledTimes(1)
    expect(options.onDragStartMT).not.toHaveBeenCalled()
    expect(await motion.get()).toBe(900)
    await gesture.up(event(140), manager)
    expect(options.onGestureEndMT).not.toHaveBeenCalled()
  })

  it('does not interrupt a zero-delta or cross-axis gesture', async () => {
    const { gesture, options } = await makePan()
    const manager = makeManager()
    await gesture.begin(event(100), manager)
    await gesture.update(event(100), manager)
    await gesture.update(event(101, 40), manager)
    expect(options.onGestureStartMT).not.toHaveBeenCalled()
  })

  it('ends a header interaction only once across pan end and touch-up', async () => {
    const { gesture, options } = await makePan([450, 900], {
      activeScroll: null,
    })
    const manager = makeManager()
    await gesture.begin(event(100), manager)
    await gesture.update(event(120), manager)
    await gesture.up(event(120), manager)
    await gesture.up(event(120), manager)
    expect(options.onGestureEndMT).toHaveBeenCalledTimes(1)
  })

  it.each(['up', 'cancel'] as const)(
    'resumes settling when native touch %s clears ownership',
    async phase => {
      const onScrollEndMT: Mock<(cancelled: boolean) => void> = vi.fn()
      const { gesture, getActiveScroll } = await makeNative({ onScrollEndMT })
      const manager = makeManager()
      await gesture.down(
        down(100, resolvedQuery({ scrollY: 80 }), false),
        manager,
      )
      await gesture.phase(phase, event(100), manager)
      expect(await getActiveScroll()).toBeNull()
      expect(onScrollEndMT).toHaveBeenCalledTimes(1)
    },
  )

  it('queries the boundary only when native fields are absent', async () => {
    const { gesture, getActiveScroll } = await makeNative()
    const manager = makeManager()
    const query = gesture.deferred()
    await gesture.down({ params: { pageX: 0, pageY: 100 }, query }, manager)
    expect(query.invoke).toHaveBeenCalledWith('getScrollInfo')
    await query.resolve({ scrollY: 0 })
    const resolvedActive = await getActiveScroll()
    expect(resolvedActive?.atStart).toBe(true)
    await gesture.up(event(100), manager)
    query.invoke.mockClear()
    await gesture.down(
      { params: { pageX: 0, pageY: 100, isAtStart: true }, query },
      manager,
    )
    expect(query.invoke).not.toHaveBeenCalled()
  })

  it.each([true, 1])(
    'accepts native start-boundary value %s',
    async atStart => {
      const { gesture, getActiveScroll } = await makeNative()
      const manager = makeManager()
      await gesture.down(down(100, resolvedQuery({ scrollY: 80 })), manager)
      await gesture.update(
        { params: { pageX: 0, pageY: 110, isAtStart: atStart } },
        manager,
      )
      const active = await getActiveScroll()
      expect(active?.atStart).toBe(true)
    },
  )

  it.each([true, 1])(
    'retains native end-boundary value %s across updates',
    async atEnd => {
      const { gesture, getActiveScroll } = await makeNative()
      const manager = makeManager()
      await gesture.down(
        { params: { pageX: 0, pageY: 100, isAtStart: true, isAtEnd: atEnd } },
        manager,
      )
      const afterDown = await getActiveScroll()
      expect(afterDown?.atEnd).toBe(true)
      await gesture.update(event(90), manager)
      const afterRetained = await getActiveScroll()
      expect(afterRetained?.atEnd).toBe(true)
      await gesture.update(
        { params: { pageX: 0, pageY: 80, isAtStart: false, isAtEnd: false } },
        manager,
      )
      const afterCleared = await getActiveScroll()
      expect(afterCleared?.atEnd).toBe(false)
    },
  )

  it.each(['start', 'end'] as const)(
    'does not combine a new %s boundary with the other stale boundary',
    async boundary => {
      const { gesture, getActiveScroll } = await makeNative()
      const manager = makeManager()
      await gesture.down(
        {
          params: {
            pageX: 0,
            pageY: 100,
            isAtStart: boundary === 'end',
            isAtEnd: boundary === 'start',
          },
        },
        manager,
      )
      await gesture.update(
        {
          params: {
            pageX: 0,
            pageY: 90,
            ...(boundary === 'start' ? { isAtStart: true } : { isAtEnd: true }),
          },
        },
        manager,
      )
      const active = await getActiveScroll()
      expect(
        boundary === 'start' ? active?.atEnd : active?.atStart,
      ).toBeUndefined()
    },
  )

  it('does not switch native consumption during a stationary boundary update', async () => {
    const { gesture } = await makeNative()
    const manager = makeManager()
    await gesture.down(
      { params: { pageX: 0, pageY: 100, isAtStart: true, isAtEnd: true } },
      manager,
    )
    await gesture.begin(event(100), manager)
    await gesture.update(event(90), manager)
    manager.consumeGesture.mockClear()
    await gesture.update(
      { params: { pageX: 0, pageY: 90, isAtStart: false, isAtEnd: false } },
      manager,
    )
    expect(manager.consumeGesture).not.toHaveBeenCalled()
  })

  it('leaves a cross-axis child gesture free to scroll', async () => {
    const { gesture, motion, options } = await makePan()
    const manager = makeManager()
    await gesture.begin(event(100, 0), manager)
    await gesture.update(event(101, 40), manager)
    expect(await motion.get()).toBe(450)
    expect(options.onDragStartMT).not.toHaveBeenCalled()
    expect(manager.fail).toHaveBeenCalled()
  })

  it('releases the native coordinator for a cross-axis child', async () => {
    const { gesture } = await makeNative()
    const manager = makeManager()
    await gesture.down(
      down(100, resolvedQuery({ scrollY: 0 }), true),
      manager,
    )
    await gesture.update(
      { params: { pageX: 40, pageY: 101, isAtStart: true } },
      manager,
    )
    expect(manager.consumeGesture).toHaveBeenCalledWith(true)
    expect(manager.fail).toHaveBeenCalled()
  })

  it('keeps a content-owned vertical pan active while reversing past its origin', async () => {
    const { gesture, motion, patchActiveScroll } = await makePan()
    const manager = makeManager()
    await motion.set(900)
    await patchActiveScroll({ atStart: false })
    await gesture.begin(event(500, 100), manager)
    await gesture.update(event(200, 106), manager)
    await gesture.update(event(500, 112), manager)
    expect(manager.fail).not.toHaveBeenCalled()
    await patchActiveScroll({ atStart: true })
    await gesture.update(event(650, 110), manager)
    expect(await motion.get()).toBe(750)
  })

  it('keeps native boundary updates active while reversing past the touch origin', async () => {
    const { gesture, getActiveScroll } = await makeNative()
    const manager = makeManager()
    await gesture.down(
      { params: { pageX: 100, pageY: 500, isAtStart: true } },
      manager,
    )
    await gesture.update(
      { params: { pageX: 106, pageY: 200, isAtStart: false } },
      manager,
    )
    await gesture.update(
      { params: { pageX: 112, pageY: 500, isAtStart: false } },
      manager,
    )
    expect(manager.fail).not.toHaveBeenCalled()
    await gesture.update(
      { params: { pageX: 110, pageY: 650, isAtStart: true } },
      manager,
    )
    const active = await getActiveScroll()
    expect(active?.atStart).toBe(true)
  })

  it('waits for meaningful displacement before classifying native touch jitter', async () => {
    const { gesture, getActiveScroll } = await makeNative()
    const manager = makeManager()
    await gesture.down(
      { params: { pageX: 100, pageY: 500, isAtStart: true } },
      manager,
    )
    await gesture.update(
      { params: { pageX: 102, pageY: 501, isAtStart: true } },
      manager,
    )
    expect(manager.fail).not.toHaveBeenCalled()
    await gesture.update(
      { params: { pageX: 102, pageY: 450, isAtStart: false } },
      manager,
    )
    const afterLeave = await getActiveScroll()
    expect(afterLeave?.atStart).toBe(false)
    await gesture.update(
      { params: { pageX: 103, pageY: 520, isAtStart: true } },
      manager,
    )
    const afterReturn = await getActiveScroll()
    expect(afterReturn?.atStart).toBe(true)
    expect(manager.fail).not.toHaveBeenCalled()
  })

  it.each([0, 3, 12])(
    'uses the configured %s pixel recognition distance for the native coordinator',
    async minDistance => {
      const { gesture } = await makeNative({ minDistance })
      const manager = makeManager()
      await gesture.down(
        { params: { pageX: 100, pageY: 500, isAtStart: true } },
        manager,
      )
      await gesture.update(
        {
          params: {
            pageX: 100 + minDistance,
            pageY: 500 + minDistance / 2,
            isAtStart: true,
          },
        },
        manager,
      )
      expect(manager.fail).not.toHaveBeenCalled()
      await gesture.update(
        {
          params: {
            pageX: 100 + minDistance,
            pageY: 450 - minDistance,
            isAtStart: false,
          },
        },
        manager,
      )
      expect(manager.fail).not.toHaveBeenCalled()
      await gesture.up(event(450 - minDistance), manager)
      await gesture.down(
        { params: { pageX: 100, pageY: 500, isAtStart: true } },
        manager,
      )
      await gesture.update(
        { params: { pageX: 101 + minDistance, pageY: 500, isAtStart: true } },
        manager,
      )
      expect(manager.fail).toHaveBeenCalledTimes(1)
    },
  )

  it.each(['top', 'bottom', 'left', 'right'] as const)(
    'keeps the %s main axis through repeated origin crossings',
    async side => {
      const { pan, scroll, motion } = await makeCoordinator([450, 900], {
        side,
        resolvedSide: side,
        activeScroll: null,
        linkScrollEndToFinishTouch: false,
      })
      await motion.set(900)
      const panManager = makeManager()
      const scrollManager = makeManager()
      const horizontal = side === 'left' || side === 'right'
      const start = event(500, 100)
      await scroll.down(
        { ...start, params: { ...start.params, isAtStart: false } },
        scrollManager,
      )
      await pan.begin(start, panManager)
      const coordinates = horizontal
        ? [event(506, 400), event(512, 100), event(510, -100), event(511, 400)]
        : [event(200, 106), event(500, 112), event(700, 110), event(200, 111)]
      for (const point of coordinates) {
        await scroll.update(
          { ...point, params: { ...point.params, isAtStart: false } },
          scrollManager,
        )
        await pan.update(point, panManager)
      }
      expect(panManager.fail).not.toHaveBeenCalled()
      expect(scrollManager.fail).not.toHaveBeenCalled()
      expect(await motion.get()).toBe(900)
    },
  )

  it('classifies a new touch independently after a vertical interaction ends', async () => {
    const { gesture } = await makeNative()
    const manager = makeManager()
    await gesture.down(
      down(500, resolvedQuery({ scrollY: 0 }), true),
      manager,
    )
    await gesture.update(event(200, 5), manager)
    await gesture.up(event(200, 5), manager)
    await gesture.down(
      down(500, resolvedQuery({ scrollY: 0 }), true),
      manager,
    )
    await gesture.update(event(501, 40), manager)
    expect(manager.fail).toHaveBeenCalledTimes(1)
  })

  it('retains a live native boundary when an older query resolves during the touch', async () => {
    const { gesture, getActiveScroll } = await makeNative()
    const manager = makeManager()
    const query = gesture.deferred()
    await gesture.down(down(100, query), manager)
    await gesture.update(
      { params: { pageX: 0, pageY: 110, isAtStart: true } },
      manager,
    )
    const beforeResolve = await getActiveScroll()
    expect(beforeResolve?.atStart).toBe(true)
    await query.resolve({ scrollY: 80 })
    const afterResolve = await getActiveScroll()
    expect(afterResolve?.atStart).toBe(true)
  })

  it('does not seed a later touch from an expired query', async () => {
    const { gesture, getActiveScroll } = await makeNative()
    const manager = makeManager()
    const oldQuery = gesture.deferred()
    await gesture.down(down(100, oldQuery), manager)
    await gesture.up(event(100), manager)
    await gesture.down(
      down(200, resolvedQuery({ scrollY: 0 }), true),
      manager,
    )
    await oldQuery.resolve({ scrollY: 80 })
    const secondTouch = await getActiveScroll()
    expect(secondTouch?.atStart).toBe(true)
    await gesture.up(event(200), manager)
    const pending = gesture.deferred()
    await gesture.down(down(300, pending), manager)
    const thirdTouch = await getActiveScroll()
    expect(thirdTouch?.atStart).toBeUndefined()
  })

  it.each([{ dragDisabled: true }, { gestureConfig: { enabled: false } }])(
    'rejects updates when dragging is disabled: %j',
    async overrides => {
      const { gesture, motion, options } = await makePan([450, 900], overrides)
      const manager = makeManager()
      await gesture.begin(event(500), manager)
      await gesture.update(event(100), manager)
      await gesture.up(event(100), manager)
      expect(await motion.get()).toBe(450)
      expect(options.onDragStartMT).not.toHaveBeenCalled()
      expect(options.onDragEndSnapMT).not.toHaveBeenCalled()
      expect(manager.fail).toHaveBeenCalled()
    },
  )

  it('reverses from content to Sheet without ending or restarting the pan', async () => {
    const { gesture, motion, patchActiveScroll } = await makePan()
    const manager = makeManager()
    await motion.set(900)
    await patchActiveScroll({ atStart: false })
    await gesture.begin(event(100), manager)
    await gesture.update(event(120), manager)
    await patchActiveScroll({ atStart: true })
    await gesture.update(event(140), manager)
    expect(await motion.get()).toBe(880)
    expect(manager.fail).not.toHaveBeenCalled()
  })

  it('ends PanGesture and NativeGesture on touchesUp and touchesCancel', async () => {
    const { pan, scroll } = await makeCoordinator([450, 900], {
      activeScroll: null,
      linkScrollEndToFinishTouch: false,
    })
    const panManager = makeManager()
    const scrollManager = makeManager()

    await pan.begin(event(500), panManager)
    await pan.up(event(500), panManager)
    expect(panManager.end).toHaveBeenCalledTimes(1)
    await pan.cancel(event(500), panManager)
    expect(panManager.end).toHaveBeenCalledTimes(2)

    // Mid-list fling lift-off ends NativeGesture manager while AndroidScrollView keeps its native momentum.
    await scroll.down(
      { params: { pageX: 0, pageY: 500, isAtStart: false, isAtEnd: false } },
      scrollManager,
    )
    await scroll.update(
      { params: { pageX: 0, pageY: 450, isAtStart: false, isAtEnd: false } },
      scrollManager,
    )
    await scroll.up(event(450), scrollManager)
    expect(scrollManager.end).toHaveBeenCalledTimes(1)

    // Swiping at boundaries or cancelling also ends native gesture cleanly.
    const boundaryManager = makeManager()
    await scroll.down(
      { params: { pageX: 0, pageY: 500, isAtStart: false, isAtEnd: true } },
      boundaryManager,
    )
    await scroll.update(
      { params: { pageX: 0, pageY: 460, isAtStart: false, isAtEnd: true } },
      boundaryManager,
    )
    await scroll.up(event(460), boundaryManager)
    expect(boundaryManager.end).toHaveBeenCalledTimes(1)
    await scroll.cancel(event(460), boundaryManager)
    expect(boundaryManager.end).toHaveBeenCalledTimes(2)
  })
})

describe('nested pan release recovery', () => {
  it.each([
    { offsets: [450, 900], position: 200, velocity: 1000, index: 0 },
    { offsets: [450, 900], position: 200, velocity: 1800, index: 1 },
    { offsets: [0, 450, 900], position: 0, velocity: 200, index: 1 },
    { offsets: [-1, 450, 900], position: 0, velocity: 200, index: 1 },
  ])(
    'recovers an opening fling without selecting closed or unresolved snaps: %j',
    async ({ offsets, position, velocity, index }) => {
      const { gesture, motion, options } = await makePan(offsets)
      const manager = makeManager()
      await gesture.begin(event(0), manager)
      await gesture.update(event(50), manager)
      await motion.set(position)
      await motion.setVelocity(velocity)
      await gesture.up(event(50), manager)
      expect(options.onDragEndCloseMT).not.toHaveBeenCalled()
      expect(options.onDragEndSnapMT).toHaveBeenCalledWith(index)
    },
  )

  it.each([
    { velocity: 0, overrides: {} },
    { velocity: 100, overrides: {} },
    { velocity: -1000, overrides: {} },
    { velocity: 1000, overrides: { flingEnabled: false } },
    { velocity: 1000, overrides: { flingMinVelocity: 1200 } },
  ])(
    'retains dismiss-zone closure without an opening fling: %j',
    async ({ velocity, overrides }) => {
      const { gesture, motion, options } = await makePan([450, 900], overrides)
      const manager = makeManager()
      await gesture.begin(event(0), manager)
      await gesture.update(event(50), manager)
      await motion.set(200)
      await motion.setVelocity(velocity)
      await gesture.up(event(50), manager)
      expect(options.onDragEndCloseMT).toHaveBeenCalledOnce()
      expect(options.onDragEndSnapMT).not.toHaveBeenCalled()
    },
  )

  it.each([-1000, 0, 1000])(
    'never dismisses with drag-to-close disabled at velocity %s',
    async velocity => {
      const { gesture, motion, options } = await makePan([450, 900], {
        enableDragToClose: false,
      })
      const manager = makeManager()
      await gesture.begin(event(0), manager)
      await gesture.update(event(50), manager)
      await motion.set(200)
      await motion.setVelocity(velocity)
      await gesture.up(event(50), manager)
      expect(options.onDragEndCloseMT).not.toHaveBeenCalled()
      expect(options.onDragEndSnapMT).toHaveBeenCalledWith(0)
    },
  )
})

describe('relations across recognizer clones', () => {
  it('retains one relation per recognizer ID across rerenders', () => {
    const native = new runtime.Gesture()
    for (let i = 0; i < 3; i++) {
      setupSheetScrollGestureRelations(native, { id: 10, type: 0 })
    }
    expect(native.simultaneousWith).toHaveLength(1)
    expect(native.waitFor).toEqual([])
    expect(native.continueWith).toEqual([])
  })
})

describe('finger-anchored Sheet resistance', () => {
  async function rubberPan(
    overrides: PanOverrides = {},
    offsets = [450, 900],
  ) {
    const result = await makePan(offsets, {
      activeScroll: null,
      rubberBand: true,
      ...overrides,
    })
    await result.motion.set(900)
    await result.gesture.begin(event(500), makeManager())
    return result
  }

  it.each([1, 2, 20, 200])(
    'maps the same 200px over-drag identically across %s updates',
    async updates => {
      const { gesture, motion } = await rubberPan()
      const manager = makeManager()
      for (let i = 1; i <= updates; i++) {
        await gesture.update(event(500 - (200 * i) / updates), manager)
      }
      expect(await motion.get()).toBeCloseTo(944.4444444444)
    },
  )

  it('never retreats while the finger continues toward the open edge', async () => {
    const { gesture, motion } = await rubberPan()
    const manager = makeManager()
    await gesture.update(event(300), manager)
    let previous = await motion.get()
    for (let i = 1; i <= 50; i++) {
      await gesture.update(event(300 - i), manager)
      const current = await motion.get()
      expect(current).toBeGreaterThan(previous)
      previous = current
    }
  })

  it('holds a stationary finger and unwinds over-drag before collapsing', async () => {
    const { gesture, motion, options } = await rubberPan()
    const manager = makeManager()
    await gesture.update(event(300), manager)
    const stretched = await motion.get()
    for (let i = 0; i < 10; i++) {
      await gesture.update(event(300), manager)
      expect(await motion.get()).toBe(stretched)
    }
    await gesture.update(event(400), manager)
    expect(await motion.get()).toBeGreaterThan(900)
    await gesture.update(event(500), manager)
    expect(await motion.get()).toBeCloseTo(900)
    await gesture.update(event(510), manager)
    expect(await motion.get()).toBeCloseTo(890)
    expect(options.onDragEndSnapMT).not.toHaveBeenCalled()
    expect(options.onDragEndCloseMT).not.toHaveBeenCalled()
  })

  it('anchors a drag that interrupts an already stretched sheet', async () => {
    const { gesture, motion } = await rubberPan()
    const manager = makeManager()
    await motion.set(940)
    await gesture.begin(event(500), manager)
    await gesture.update(event(499), manager)
    expect(await motion.get()).toBeGreaterThan(940)
    expect(await motion.get()).toBeLessThan(941)
    await gesture.update(event(500), manager)
    expect(await motion.get()).toBeCloseTo(940)
  })

  it('maps resistance from total displacement across the maximum snap', async () => {
    const { gesture, motion } = await rubberPan()
    const manager = makeManager()
    await motion.set(800)
    await gesture.begin(event(500), manager)
    for (let i = 1; i <= 300; i++) {
      await gesture.update(event(500 - i), manager)
    }
    expect(await motion.get()).toBeCloseTo(944.4444444444)
  })

  it('keeps lower resistance finger-anchored when dismissal is disabled', async () => {
    const { gesture, motion, options } = await rubberPan({
      enableDragToClose: false,
    })
    const manager = makeManager()
    await motion.set(450)
    await gesture.begin(event(500), manager)
    for (let i = 1; i <= 200; i++) {
      await gesture.update(event(500 + i), manager)
    }
    expect(await motion.get()).toBeCloseTo(405.5555555556)
    await gesture.update(event(500), manager)
    expect(await motion.get()).toBeCloseTo(450)
    expect(options.onDragEndCloseMT).not.toHaveBeenCalled()
  })

  it('keeps a physical touch active after the pan recognizer ends', async () => {
    const { gesture, motion, options } = await rubberPan()
    const manager = makeManager()
    await gesture.down(event(500), manager)
    await gesture.update(event(300), manager)
    const stretched = await motion.get()
    await gesture.end(event(300), manager)
    expect(options.onDragEndSnapMT).not.toHaveBeenCalled()
    expect(options.onGestureEndMT).not.toHaveBeenCalled()
    expect(await motion.get()).toBe(stretched)
    await gesture.up(event(300), manager)
    expect(options.onDragEndSnapMT.mock.calls).toEqual([[1]])
    expect(options.onGestureEndMT).toHaveBeenCalledOnce()
  })

  it('keeps a known non-scrollable target with Sheet resistance', async () => {
    const { gesture, motion } = await rubberPan({
      activeScroll: { manager: makeManager(), atStart: true, atEnd: true },
    })
    const manager = makeManager()
    await gesture.update(event(300), manager)
    expect(await motion.get()).toBeCloseTo(944.4444444444)
    await gesture.update(event(500), manager)
    expect(await motion.get()).toBeCloseTo(900)
  })
})

describe('Sheet ownership segments and physical release', () => {
  it('discards native-owned travel before Sheet takes over a reversal', async () => {
    const { gesture, motion, patchActiveScroll } = await makePan()
    const manager = makeManager()
    await motion.set(800)
    await gesture.begin(event(500), manager)
    await gesture.update(event(200), manager)
    expect(await motion.get()).toBe(900)
    await gesture.update(event(100), manager)
    await patchActiveScroll({ atStart: false })
    await gesture.update(event(300), manager)
    expect(await motion.get()).toBe(900)
    await patchActiveScroll({ atStart: true })
    await gesture.update(event(310), manager)
    expect(await motion.get()).toBe(890)
  })

  it.each(['native-first', 'pan-first'] as const)(
    'hands a fresh content swipe the gesture during a handle rebound (%s)',
    async order => {
      const { pan, scroll, motion, options } = await makeCoordinator(
        [450, 900],
        {
          activeScroll: null,
          rubberBand: true,
          linkScrollEndToFinishTouch: false,
        },
      )
      const panManager = makeManager()
      const scrollManager = makeManager()

      await motion.set(900)
      await pan.begin(event(500), panManager)
      await pan.update(event(300), panManager)
      expect(await motion.get()).toBeGreaterThan(920)
      await pan.up(event(300), panManager)
      expect(options.onDragEndSnapMT.mock.calls).toEqual([[1]])
      options.onGestureStartMT.mockClear()
      options.onDragStartMT.mockClear()

      // Sample the Sheet partway through the release animation.
      await motion.set(920)
      const start = {
        params: { pageX: 0, pageY: 500, isAtStart: true, isAtEnd: false },
      }
      await scroll.down(start, scrollManager)
      await scroll.begin(start, scrollManager)
      await pan.down(start, panManager)
      await pan.begin(start, panManager)
      const move = event(480)
      if (order === 'native-first') {
        await scroll.update(move, scrollManager)
        await pan.update(move, panManager)
      } else {
        await pan.update(move, panManager)
        await scroll.update(move, scrollManager)
      }

      expect(scrollManager.consumeGesture.mock.calls).toEqual([[true]])
      expect(options.onGestureStartMT).not.toHaveBeenCalled()
      expect(options.onDragStartMT).not.toHaveBeenCalled()
      expect(await motion.get()).toBe(920)

      await motion.set(900)
      await scroll.update(event(460), scrollManager)
      await pan.update(event(460), panManager)
      expect(await motion.get()).toBe(900)
      expect(scrollManager.consumeGesture.mock.calls).toEqual([[true]])
    },
  )

  it.each(['native-first', 'pan-first'] as const)(
    'settles once when physical release callbacks arrive %s',
    async order => {
      const { pan, scroll, motion, options } = await makeCoordinator()
      const manager = makeManager()
      await scroll.down(
        { params: { pageX: 0, pageY: 500, isAtStart: true, isAtEnd: false } },
        manager,
      )
      await pan.begin(event(500), manager)
      await pan.update(event(480), manager)
      expect(await motion.get()).toBe(470)
      if (order === 'native-first') {
        await scroll.up(event(480), manager)
        await pan.up(event(480), manager)
      } else {
        await pan.up(event(480), manager)
        await scroll.up(event(480), manager)
      }
      expect(options.onDragEndSnapMT).toHaveBeenCalledOnce()
      expect(options.onDragEndCloseMT).not.toHaveBeenCalled()
    },
  )

  it('uses native touch completion even if the pan no longer receives events', async () => {
    const { pan, scroll, options } = await makeCoordinator()
    const manager = makeManager()
    await scroll.down(
      { params: { pageX: 0, pageY: 500, isAtStart: true } },
      manager,
    )
    await pan.begin(event(500), manager)
    await pan.update(event(480), manager)
    await pan.end(event(480), manager)
    expect(options.onDragEndSnapMT).not.toHaveBeenCalled()
    await scroll.up(event(480), manager)
    expect(options.onDragEndSnapMT).toHaveBeenCalledOnce()
  })

  it('replaces an imperative animation when the finger moves again', async () => {
    const { gesture, motion, options } = await makePan([450, 900], {
      activeScroll: null,
    })
    const manager = makeManager()
    await gesture.begin(event(500), manager)
    await gesture.update(event(490), manager)
    await motion.set(600)
    await gesture.update(event(480), manager)
    expect(await motion.get()).toBe(610)
    expect(options.onDragStartMT).toHaveBeenCalledTimes(2)
  })

  it('keeps existing resistance through a resize and selects the new release snap', async () => {
    const { gesture, motion, options, setOffsets } = await makePan(
      [450, 900],
      {
        activeScroll: null,
        rubberBand: true,
      },
    )
    const manager = makeManager()
    await motion.set(900)
    await gesture.begin(event(500), manager)
    await gesture.update(event(300), manager)
    await setOffsets([450, 800])
    const stretched = await motion.get()
    await gesture.update(event(300), manager)
    expect(await motion.get()).toBe(stretched)
    await gesture.update(event(299), manager)
    expect(await motion.get()).toBeGreaterThan(stretched)
    await gesture.up(event(299), manager)
    expect(options.onDragEndSnapMT).toHaveBeenCalledWith(1)
  })

  it('settles cancellation without using stale fling velocity to dismiss', async () => {
    const { gesture, motion, options } = await makePan()
    const manager = makeManager()
    await gesture.begin(event(500), manager)
    await gesture.update(event(750), manager)
    await motion.setVelocity(-1800)
    await gesture.cancel(event(750), manager)
    expect(options.onDragEndCloseMT).not.toHaveBeenCalled()
    expect(motion.updateVelocity).toHaveBeenCalledWith(0)
    expect(options.onDragEndSnapMT.mock.calls).toEqual([[0]])
    await gesture.up(event(750), manager)
  })
})

describe('Sheet pan resistance directions', () => {
  it.each(
    [
      { side: 'bottom', enableRTL: false, horizontal: false, sign: -1 },
      { side: 'top', enableRTL: false, horizontal: false, sign: 1 },
      { side: 'left', enableRTL: false, horizontal: true, sign: 1 },
      { side: 'right', enableRTL: false, horizontal: true, sign: -1 },
      { side: 'start', enableRTL: false, horizontal: true, sign: 1 },
      { side: 'start', enableRTL: true, horizontal: true, sign: -1 },
      { side: 'end', enableRTL: false, horizontal: true, sign: -1 },
      { side: 'end', enableRTL: true, horizontal: true, sign: 1 },
    ] as const,
  )(
    'preserves $side displacement with RTL=$enableRTL',
    async ({ side, enableRTL, horizontal, sign }) => {
      const { gesture, motion } = await makePan([450, 900], {
        activeScroll: null,
        side,
        enableRTL,
        rubberBand: true,
      })
      const manager = makeManager()
      const point = (distance: number) =>
        horizontal ? event(0, distance * sign) : event(distance * sign)
      await motion.set(900)
      await gesture.begin(point(0), manager)
      for (let i = 1; i <= 200; i++) {
        await gesture.update(point(i), manager)
      }
      expect(await motion.get()).toBeCloseTo(944.4444444444)
      await gesture.update(point(0), manager)
      expect(await motion.get()).toBeCloseTo(900)
    },
  )

  it('anchors on the stopped position when Sheet first acquires the drag', async () => {
    const { gesture, motion } = await makePan([450, 900], {
      activeScroll: null,
      rubberBand: true,
    })
    const manager = makeManager()
    await motion.setJumpOnDragStart(900)
    await gesture.begin(event(500), manager)
    await gesture.update(event(490), manager)
    expect(await motion.get()).toBeGreaterThan(900)
    expect(await motion.get()).toBeLessThan(910)
  })

  it.each([{ offsets: [0, 450, 900] }, { offsets: [-1, 0, 900, 450] }])(
    'preserves open snap identity on cancellation with offsets $offsets',
    async ({ offsets }) => {
      const { gesture, motion, options } = await makePan(offsets)
      const manager = makeManager()
      await gesture.begin(event(500), manager)
      await gesture.update(event(900), manager)
      await motion.set(0)
      await gesture.cancel(event(900), manager)
      const expected = offsets.indexOf(
        Math.min(...offsets.filter(offset => offset > 0)),
      )
      expect(options.onDragEndSnapMT.mock.calls).toEqual([[expected]])
      expect(options.onDragEndCloseMT).not.toHaveBeenCalled()
    },
  )

  it('fires onDragStartMT once per physical gesture across rebases and same-touch scroll handoff reversals', async () => {
    const onDragRebaseMT: Mock<() => void> = vi.fn()
    const { gesture, motion, options, getActiveScroll } = await makePan(
      [450, 900],
      {
        activeScroll: {
          manager: makeManager(),
          consuming: false,
          atStart: true,
          atEnd: false,
        },
        onDragRebaseMT,
      },
    )
    const manager = makeManager()
    await motion.set(890)
    await gesture.begin(event(500), manager)
    // 1. Expand Sheet to max (900): fires onDragStartMT once.
    await gesture.update(event(490), manager)
    expect(await motion.get()).toBe(900)
    expect(options.onDragStartMT).toHaveBeenCalledTimes(1)
    // 2. Further upward movement hands off to scroll content.
    await gesture.update(event(470), manager)
    const handedOffScroll = await getActiveScroll()
    expect(handedOffScroll?.consuming).toBe(true)
    // 3. Reverse downward while content is still atStart: Sheet re-acquires drag without duplicate onDragStartMT.
    await gesture.update(event(510), manager)
    expect(await motion.get()).toBe(860)
    expect(options.onDragStartMT).toHaveBeenCalledTimes(1)
    expect(onDragRebaseMT).toHaveBeenCalledTimes(1)
    // 4. External rebase mid-drag also uses onDragRebaseMT rather than firing onDragStartMT again.
    await motion.set(700)
    await gesture.update(event(520), manager)
    expect(await motion.get()).toBe(690)
    expect(options.onDragStartMT).toHaveBeenCalledTimes(1)
    expect(onDragRebaseMT).toHaveBeenCalledTimes(2)
    await gesture.up(event(520), manager)
  })
})

describe('useSheetNativeScrollGesture boundary fallback', () => {
  it('ignores touchesDown when boundary params are missing and currentTarget lacks invoke', async () => {
    const { gesture, getActiveScroll } = await makeNative({
      resolvedSide: 'bottom',
      initialPosition: 400,
      offsets: [400],
    })
    const manager = makeManager()
    await expect(
      gesture.down(
        { params: { pageX: 100, pageY: 500 }, emptyTarget: true },
        manager,
      ),
    ).resolves.toBeUndefined()
    await expect(
      gesture.down({ params: { pageX: 100, pageY: 500 } }, manager),
    ).resolves.toBeUndefined()
    const active = await getActiveScroll()
    expect(active?.atStart).toBeUndefined()
  })
})

describe('nested scroll side-aware collapse, fling, and race regressions', () => {
  it('scrolls top-sheet content downward from scrollY=0 before collapsing at isAtEnd=true', async () => {
    const { pan, scroll, motion } = await makeCoordinator([450, 900], {
      side: 'top',
      resolvedSide: 'top',
      activeScroll: null,
      linkScrollEndToFinishTouch: true,
    })
    await motion.set(900)
    const panManager = makeManager()
    const scrollManager = makeManager()

    // 1. At scrollY=0 (isAtStart=true, isAtEnd=false), dragging finger UP scrolls list instead of collapsing top sheet.
    await scroll.down(
      { params: { pageX: 100, pageY: 500, isAtStart: true, isAtEnd: false } },
      scrollManager,
    )
    await pan.begin(event(500, 100), panManager)
    await scroll.update(
      { params: { pageX: 100, pageY: 400, isAtStart: true, isAtEnd: false } },
      scrollManager,
    )
    await pan.update(event(400, 100), panManager)
    expect(await motion.get()).toBe(900)
    expect(scrollManager.consumeGesture).toHaveBeenLastCalledWith(true)

    // 2. Once list reaches isAtEnd=true, continuing finger UP collapses the top sheet in the same touch.
    await scroll.update(
      { params: { pageX: 100, pageY: 250, isAtStart: false, isAtEnd: true } },
      scrollManager,
    )
    await pan.update(event(250, 100), panManager)
    expect(scrollManager.consumeGesture).toHaveBeenLastCalledWith(false)
    expect(await motion.get()).toBe(750)
  })

  it('scrolls left-drawer content toward isAtEnd before collapsing and queries getScrollInfo when isAtEnd is omitted', async () => {
    const { pan, scroll, motion, getActiveScroll } = await makeCoordinator(
      [180, 320],
      {
        side: 'left',
        resolvedSide: 'left',
        activeScroll: null,
        linkScrollEndToFinishTouch: false,
      },
    )
    await motion.set(320)
    const panManager = makeManager()
    const scrollManager = makeManager()

    // touchesDown supplies scrollX=0 (atStart=true) without isAtEnd -> getScrollInfo resolves atEnd=false.
    await scroll.down(
      {
        params: { pageX: 280, pageY: 300, scrollX: 0 },
        query: resolvedQuery({
          scrollY: 0,
          scrollX: 0,
          scrollWidth: 600,
          clientWidth: 280,
        }),
      },
      scrollManager,
    )
    const initialActive = await getActiveScroll()
    expect(initialActive?.atStart).toBe(true)
    expect(initialActive?.atEnd).toBe(false)

    await pan.begin(event(300, 280), panManager)
    await scroll.update(
      { params: { pageX: 200, pageY: 300, isAtStart: true, isAtEnd: false } },
      scrollManager,
    )
    await pan.update(event(300, 200), panManager)
    expect(await motion.get()).toBe(320)

    await scroll.update(
      { params: { pageX: 120, pageY: 300, isAtStart: false, isAtEnd: true } },
      scrollManager,
    )
    await pan.update(event(300, 120), panManager)
    expect(await motion.get()).toBe(240)
  })

  it('closes on a fast closing fling from above dismissLine when drag-to-close is enabled', async () => {
    const { gesture, motion, options } = await makePan([300, 600], {
      viewportSize: 1000,
      dismissThreshold: 0.15,
    })
    const manager = makeManager()
    await motion.set(300)
    await gesture.begin(event(500), manager)
    await gesture.update(event(540), manager) // current = 260 (> dismissLine 150)
    await motion.setVelocity(-1500)
    await gesture.up(event(540), manager)
    expect(options.onDragEndCloseMT).toHaveBeenCalledTimes(1)
    expect(options.onDragEndSnapMT).not.toHaveBeenCalled()
  })

  it('settles the Sheet on release after a below-maximum drag reverses into scrolled content', async () => {
    const { gesture, motion, options } = await makePan([300, 600], {
      activeScroll: { manager: makeManager(), atStart: false, atEnd: false },
    })
    const manager = makeManager()
    await motion.set(300)
    await gesture.begin(event(500), manager)
    await gesture.update(event(350), manager) // expands 300 -> 450
    expect(await motion.get()).toBe(450)
    await motion.setVelocity(-1500)
    await gesture.update(event(355), manager) // -5px reversal into content
    await gesture.up(event(355), manager)
    expect(motion.updateVelocity).toHaveBeenCalledWith(0)
    expect(options.onDragEndCloseMT).not.toHaveBeenCalled()
    expect(options.onDragEndSnapMT).toHaveBeenCalledTimes(1)
  })

  it('skips passive handoff settlement when canSettleHandoffMT reports an imperative close or snap', async () => {
    const { gesture, options, setCanSettleHandoff } = await makePan(
      [300, 600],
      {
        canSettleHandoff: true,
      },
    )
    const manager = makeManager()
    await gesture.begin(event(600), manager)
    await gesture.update(event(150), manager) // reaches 600
    await gesture.update(event(100), manager) // hands off at max
    await setCanSettleHandoff(false) // imperative close() / snapTo() superseded interaction
    await gesture.up(event(100), manager)
    expect(options.onReleaseAtMaxMT).not.toHaveBeenCalled()
    expect(options.onDragEndSnapMT).not.toHaveBeenCalled()
  })

  it('preserves getScrollInfo atStart=true when initial update reports only isAtEnd=false', async () => {
    const { gesture, getActiveScroll } = await makeNative({
      resolvedSide: 'bottom',
      initialPosition: 600,
      offsets: [300, 600],
    })
    const manager = makeManager()
    await gesture.down(
      {
        params: { pageX: 100, pageY: 500 },
        query: resolvedQuery({ scrollY: 0 }),
      },
      manager,
    )
    const afterDown = await getActiveScroll()
    expect(afterDown?.atStart).toBe(true)
    expect(afterDown?.atEnd).toBeUndefined()

    await gesture.update(
      { params: { pageX: 100, pageY: 550, isAtEnd: false } },
      manager,
    )
    const afterFirstUpdate = await getActiveScroll()
    expect(afterFirstUpdate?.atStart).toBe(true)
    expect(afterFirstUpdate?.atEnd).toBe(false)

    // Reaching isAtEnd=true without isAtStart still invalidates stale atStart=true.
    await gesture.update(
      { params: { pageX: 100, pageY: 350, isAtEnd: true } },
      manager,
    )
    const afterEnd = await getActiveScroll()
    expect(afterEnd?.atStart).toBeUndefined()
    expect(afterEnd?.atEnd).toBe(true)
  })

  it('responds immediately on reversal without an invisible over-travel dead zone when rubberBand=false', async () => {
    const { gesture, motion } = await makePan([300], {
      side: 'right',
      rubberBand: false,
      activeScroll: null,
    })
    const manager = makeManager()
    await motion.set(300)
    await gesture.begin(event(300, 200), manager)
    await gesture.update(event(300, 100), manager) // +100px past max=300
    expect(await motion.get()).toBe(300)
    await gesture.update(event(300, 140), manager) // -40px toward close
    expect(await motion.get()).toBe(260)
  })
})

describe('scrollHandoff strategies', () => {
  it('expand-only expands via scroll content and keeps collapsing in content (even for short content), while handles still close', async () => {
    const { pan, scroll, motion, options, getActiveScroll } =
      await makeCoordinator([450, 900], {
        scrollHandoff: 'expand-only',
        enableDragToClose: true,
        linkScrollEndToFinishTouch: false,
      })
    const panManager = makeManager()
    const scrollManager = makeManager()

    // 1. Expand 450 -> 900 from scroll view and hand off into content; reversing at start keeps sheet at 900.
    const startEvt = {
      params: { pageX: 0, pageY: 500, isAtStart: true, isAtEnd: false },
    }
    await scroll.down(startEvt, scrollManager)
    await pan.begin(startEvt, panManager)
    await pan.update(event(50), panManager)
    expect(await motion.get()).toBe(900)
    await pan.update(event(-20), panManager)
    expect(await getActiveScroll()).toMatchObject({ consuming: true })
    await pan.update(event(120), panManager)
    expect(await motion.get()).toBe(900)
    expect(await getActiveScroll()).toMatchObject({ consuming: true })
    await scroll.up(event(120), scrollManager)
    await pan.up(event(120), panManager)
    expect(options.onReleaseAtMaxMT).toHaveBeenCalledWith(1)

    // 2. Starting at 450 on short/non-scrollable content and pulling down stays in content.
    await motion.set(450)
    const shortEvt = {
      params: { pageX: 0, pageY: 500, isAtStart: true, isAtEnd: true },
    }
    await scroll.down(shortEvt, scrollManager)
    await pan.begin(shortEvt, panManager)
    await pan.update(event(580), panManager)
    expect(await motion.get()).toBe(450)
    expect(await getActiveScroll()).toMatchObject({ consuming: true })
    await scroll.up(event(580), scrollManager)
    await pan.up(event(580), panManager)

    // 3. Uncommitted expand reversal (450 -> 650 -> 450) returns smoothly to start floor 450 without closing.
    const revEvt = {
      params: { pageX: 0, pageY: 500, isAtStart: true, isAtEnd: false },
    }
    await scroll.down(revEvt, scrollManager)
    await pan.begin(revEvt, panManager)
    await pan.update(event(300), panManager)
    expect(await motion.get()).toBe(650)
    await pan.update(event(600), panManager)
    expect(await motion.get()).toBe(450)
    await pan.update(event(650), panManager)
    expect(await motion.get()).toBe(450)
    expect(await getActiveScroll()).toMatchObject({ consuming: true })
    await scroll.up(event(650), scrollManager)
    await pan.up(event(650), panManager)

    // 4. Non-scroll handle drags (activeScroll = null) still collapse and close normally.
    const {
      gesture: handlePan,
      motion: handleMotion,
      options: handleOptions,
    } = await makePan([450, 900], {
      activeScroll: null,
      scrollHandoff: 'expand-only',
      enableDragToClose: true,
    })
    await handleMotion.set(450)
    await handlePan.begin(event(500), panManager)
    await handlePan.update(event(860), panManager)
    expect(await handleMotion.get()).toBe(90)
    await handlePan.up(event(860), panManager)
    expect(handleOptions.onDragEndCloseMT).toHaveBeenCalledTimes(1)
  })

  it('edge-collapse stops at collapse boundary after leaving it during the same touch, then collapses on a fresh touch', async () => {
    const { pan, scroll, motion, getActiveScroll } = await makeCoordinator(
      [450, 900],
      {
        scrollHandoff: 'edge-collapse',
        linkScrollEndToFinishTouch: false,
      },
    )
    const panManager = makeManager()
    const scrollManager = makeManager()

    // Touch 1: starts scrolled away (isAtStart: false), reaches start mid-swipe -> stays at 900.
    await motion.set(900)
    const scrolledDown = {
      params: { pageX: 0, pageY: 500, isAtStart: false, isAtEnd: false },
    }
    await scroll.down(scrolledDown, scrollManager)
    await pan.begin(scrolledDown, panManager)
    await scroll.update(
      { params: { pageX: 0, pageY: 540, isAtStart: false, isAtEnd: false } },
      scrollManager,
    )
    await pan.update(event(540), panManager)
    await scroll.update(
      { params: { pageX: 0, pageY: 650, isAtStart: true, isAtEnd: false } },
      scrollManager,
    )
    await pan.update(event(650), panManager)
    expect(await motion.get()).toBe(900)
    expect(await getActiveScroll()).toMatchObject({ consuming: true })
    await scroll.up(event(650), scrollManager)
    await pan.up(event(650), panManager)

    // Touch 2: fresh touch already at start collapses cleanly.
    const atTop = {
      params: { pageX: 0, pageY: 500, isAtStart: true, isAtEnd: false },
    }
    await scroll.down(atTop, scrollManager)
    await pan.begin(atTop, panManager)
    await scroll.update(
      { params: { pageX: 0, pageY: 620, isAtStart: true, isAtEnd: false } },
      scrollManager,
    )
    await pan.update(event(620), panManager)
    expect(await motion.get()).toBe(780)
    await scroll.up(event(620), scrollManager)
    await pan.up(event(620), panManager)
  })

  it('edge-collapse tracks the end boundary for top sheets and handles async getScrollInfo atStart', async () => {
    const topCoord = await makeCoordinator([450, 900], {
      side: 'top',
      resolvedSide: 'top',
      scrollHandoff: 'edge-collapse',
      linkScrollEndToFinishTouch: false,
    })
    const pm1 = makeManager()
    const sm1 = makeManager()
    await topCoord.motion.set(900)
    // Top sheet collapses upward (decreasing pageY); scroll away from end (isAtEnd: false) locks out mid-swipe collapse.
    const awayFromEnd = {
      params: { pageX: 0, pageY: 500, isAtStart: true, isAtEnd: false },
    }
    await topCoord.scroll.down(awayFromEnd, sm1)
    await topCoord.pan.begin(awayFromEnd, pm1)
    await topCoord.scroll.update(
      { params: { pageX: 0, pageY: 460, isAtStart: true, isAtEnd: false } },
      sm1,
    )
    await topCoord.pan.update(event(460), pm1)
    await topCoord.scroll.update(
      { params: { pageX: 0, pageY: 350, isAtStart: false, isAtEnd: true } },
      sm1,
    )
    await topCoord.pan.update(event(350), pm1)
    expect(await topCoord.motion.get()).toBe(900)
    await topCoord.scroll.up(event(350), sm1)
    await topCoord.pan.up(event(350), pm1)

    // Bottom sheet with pending async getScrollInfo resolving atStart: true still collapses.
    const asyncCoord = await makeCoordinator([450, 900], {
      scrollHandoff: 'edge-collapse',
      linkScrollEndToFinishTouch: false,
    })
    const pm2 = makeManager()
    const sm2 = makeManager()
    await asyncCoord.motion.set(900)
    const q = asyncCoord.scroll.deferred()
    await asyncCoord.scroll.down(
      { params: { pageX: 0, pageY: 500 }, query: q },
      sm2,
    )
    await asyncCoord.pan.begin(event(500), pm2)
    await asyncCoord.pan.update(event(520), pm2)
    expect(await asyncCoord.motion.get()).toBe(900)
    await q.resolve({ scrollY: 0 })
    await asyncCoord.pan.update(event(620), pm2)
    expect(await asyncCoord.motion.get()).toBe(800)
    await asyncCoord.scroll.up(event(620), sm2)
    await asyncCoord.pan.up(event(620), pm2)
  })

  it('scrollHandoff false disables both directions in scroll content while non-scroll headers still drag', async () => {
    const { gesture: pan, motion, getActiveScroll } = await makePan(
      [450, 900],
      {
        activeScroll: { atStart: true, atEnd: false, consuming: false },
        scrollHandoff: false,
      },
    )
    const panManager = makeManager()
    await motion.set(450)
    await pan.begin(event(500), panManager)
    await pan.update(event(200), panManager)
    await pan.update(event(600), panManager)
    expect(await motion.get()).toBe(450)
    expect(await getActiveScroll()).toMatchObject({ consuming: true })
    await pan.up(event(600), panManager)

    const { gesture: headerPan, motion: headerMotion } = await makePan(
      [450, 900],
      {
        activeScroll: null,
        scrollHandoff: false,
      },
    )
    await headerMotion.set(450)
    await headerPan.begin(event(500), panManager)
    await headerPan.update(event(300), panManager)
    expect(await headerMotion.get()).toBe(650)
  })
})
