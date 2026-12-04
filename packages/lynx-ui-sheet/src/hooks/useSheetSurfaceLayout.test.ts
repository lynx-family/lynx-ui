// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  runOnBackground,
  runOnMainThread,
  useMainThreadRef,
} from '@lynx-js/react'

import { PresenceState } from '@lynx-js/lynx-ui-presence'
import { useMotionValueRef } from '@lynx-js/motion/mini'
import type { MotionValue } from '@lynx-js/motion/mini'
import { act, cleanup, renderHook } from '@lynx-js/react/testing-library'
import type { MainThread } from '@lynx-js/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { SheetLayoutRect } from '../context'
import type {
  SheetContentProps,
  SheetCornerRadius,
  SheetSurfaceFrame,
  SheetViewportInsets,
  SheetViewportSize,
} from '../types'
import { useSheetBodyInsets } from './useSheetBodyInsets'
import { useSheetSurface } from './useSheetSurface'
import { useSheetSurfaceLayout } from './useSheetSurfaceLayout'
import {
  normalizeInset,
  resolveSurfaceHorizontalFrame,
} from '../utils/surfaceFrame'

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

const UNDEFINED_TOKEN = '__TEST_UNDEFINED__'
const NAN_TOKEN = '__TEST_NAN__'
const POS_INF_TOKEN = '__TEST_POS_INFINITY__'
const NEG_INF_TOKEN = '__TEST_NEG_INFINITY__'

function encodeForMT(value: unknown): unknown {
  if (value === undefined) return UNDEFINED_TOKEN
  if (typeof value === 'number') {
    if (Number.isNaN(value)) return NAN_TOKEN
    if (value === Number.POSITIVE_INFINITY) return POS_INF_TOKEN
    if (value === Number.NEGATIVE_INFINITY) return NEG_INF_TOKEN
    return value
  }
  if (Array.isArray(value)) {
    return value.map(item => encodeForMT(item))
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        out[k] = encodeForMT(v)
      }
    }
    return out
  }
  return value
}

function decodeFromMT(value: unknown): unknown {
  'main thread'
  if (value === UNDEFINED_TOKEN) return undefined
  if (value === NAN_TOKEN) return Number.NaN
  if (value === POS_INF_TOKEN) return Number.POSITIVE_INFINITY
  if (value === NEG_INF_TOKEN) return Number.NEGATIVE_INFINITY
  if (Array.isArray(value)) {
    const out: unknown[] = []
    for (const item of value) {
      out.push(decodeFromMT(item))
    }
    return out
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    const record = value as Record<string, unknown>
    for (const key of Object.keys(record)) {
      out[key] = decodeFromMT(record[key])
    }
    return out
  }
  return value
}

const LAYOUT_KEYS = ['width', 'height', 'top', 'bottom', 'left', 'right']

type StylePatch = Record<string, string | null>
type StyleSpy = ReturnType<typeof vi.fn<(style: StylePatch) => void>>

function assertNoLayoutWrites(spy: StyleSpy) {
  for (const call of spy.mock.calls) {
    const style = call[0] as Record<string, unknown>
    for (const key of LAYOUT_KEYS) {
      expect(style).not.toHaveProperty(key)
    }
  }
}

interface AttachElementOptions {
  nodeId?: string
  freshWrapper?: boolean
}

interface SurfaceHarnessProps {
  activeFrame: SheetSurfaceFrame | undefined
  activeRadius: SheetCornerRadius | undefined
  baseStyle: SheetContentProps['style']
  screenWidth: number
  screenHeight: number
  resolvedSide: 'bottom' | 'right' | 'left' | 'top'
  enableRTL: boolean
  maxSnapSize: number
  hasFitSnapPoint: boolean
  fitMinSize: number | undefined
  fitMaxSize: number | undefined
  onStyleWrite: (target: string, patch: StylePatch) => void
}

function useSurfaceHarness(props: SurfaceHarnessProps) {
  const {
    activeFrame,
    activeRadius,
    baseStyle,
    screenWidth,
    screenHeight,
    resolvedSide,
    enableRTL,
    maxSnapSize,
    hasFitSnapPoint,
    fitMinSize,
    fitMaxSize,
    onStyleWrite,
  } = props

  const position = useMotionValueRef(400)
  const presence = useMainThreadRef<PresenceState>(PresenceState.Entered)
  const sheetSizeMTRef = useMainThreadRef<number>(maxSnapSize)
  const movingSurfaceMTRef = useMainThreadRef<MainThread.Element | null>(null)
  const elementsMTRef = useMainThreadRef<Record<string, MainThread.Element>>({})
  const rawNodePointersMTRef = useMainThreadRef<Record<string, object>>({})
  const detachAnimMTRef = useMainThreadRef<(() => void) | null>(null)

  function initialSize() {
    'main thread'
    return 400
  }

  const surfaceHandle = useSheetSurface({
    frame: activeFrame,
    cornerRadius: activeRadius,
  })
  const layout = useSheetSurfaceLayout({
    position,
    presence,
    resolvedSide,
    enableRTL,
    surface: surfaceHandle,
    surfaceStyle: baseStyle,
    screenHeight,
    screenWidth,
    allowOverDrag: false,
    sheetSizeMTRef,
    movingSurfaceMTRef,
    maxSnapSize,
    hasFitSnapPoint,
    fitMinSize,
    fitMaxSize,
    initialSize,
    initialSnap: 0,
  })
  const bodyInsets = useSheetBodyInsets({
    resolvedSide: layout.bodyContext.resolvedSide,
    enableRTL: layout.bodyContext.enableRTL,
    screenWidth: layout.bodyContext.viewportWidth,
    screenHeight: layout.bodyContext.viewportHeight,
    maxSnapSize: layout.bodyContext.maxSnapSize,
    hasFitSnapPoint: layout.bodyContext.hasFitSnapPoint,
    fitMinSize: layout.bodyContext.fitMinSize,
    fitMaxSize: layout.bodyContext.fitMaxSize,
    hubMTRef: layout.bodyContext.hubMTRef,
  })

  const controllerMTRef = surfaceHandle.controllerRef
  const setSheetRefFn = layout.setSheetMTRef
  const setSurfaceRefFn = layout.setSurfaceMTRef
  const setViewportRefFn = layout.setViewportMTRef
  const settleSurfaceFn = layout.settleSurfaceMT
  const openSurfaceFn = layout.openSurfaceMT
  const dragSurfaceFn = layout.dragSurfaceMT
  const getLayoutViewportSizeFn = layout.getViewportSizeMT
  const measureBodyParentFn = layout.measureBodyParentMT
  const measureSurfaceFn = layout.measureSurfaceMT
  const setBodyRefFn = bodyInsets.setBodyMTRef
  const setBodyClipRefFn = bodyInsets.setBodyClipMTRef
  const setBodySlotRefFn = bodyInsets.setBodySlotMTRef
  const setBodyIntrinsicRefFn = bodyInsets.setBodyIntrinsicMTRef
  const measureBodyFn = bodyInsets.measureBodyMT
  const measureIntrinsicBodyFn = bodyInsets.measureIntrinsicBodyMT
  const hasFitBodyFn = bodyInsets.hasFitBodyMT

  function resolveElementMT(
    name: string,
    nodeId: string,
    freshWrapper: boolean,
  ): MainThread.Element {
    'main thread'
    const existing = elementsMTRef.current[name]
    if (!freshWrapper && existing) {
      return existing
    }
    const pointers = rawNodePointersMTRef.current
    if (!pointers[nodeId]) {
      pointers[nodeId] = {}
    }
    const rawPtr = pointers[nodeId]
    const reportStyle = runOnBackground(onStyleWrite)
    const created = {
      element: rawPtr,
      setStyleProperties: (patch: StylePatch) => {
        reportStyle(name, patch)
      },
    } as unknown as MainThread.Element
    elementsMTRef.current[name] = created
    return created
  }

  function mountInitialRefsMT() {
    'main thread'
    movingSurfaceMTRef.current = resolveElementMT('moving', 'moving', false)
    setSurfaceRefFn(resolveElementMT('surface', 'surface', false))
    setViewportRefFn(resolveElementMT('viewport', 'viewport', false))
  }

  function setPositionOpMT(value: number) {
    'main thread'
    position.current.set(value)
  }

  function clearPositionOpMT() {
    'main thread'
    position.current = null as unknown as MotionValue<number>
  }

  function setPositionAnimatingOpMT(animating: boolean) {
    'main thread'
    detachAnimMTRef.current?.()
    detachAnimMTRef.current = null
    if (animating && position.current) {
      detachAnimMTRef.current = position.current.attach(() => undefined)
    }
  }

  function setPresenceOpMT(nextState: PresenceState) {
    'main thread'
    presence.current = nextState
  }

  function setSheetSizeOpMT(nextSize: number) {
    'main thread'
    sheetSizeMTRef.current = nextSize
  }

  function setFrameOpMT(encodedFrame: unknown, encodedOpts: unknown) {
    'main thread'
    const decodedFrame = decodeFromMT(encodedFrame) as SheetSurfaceFrame
    const decodedOpts = decodeFromMT(encodedOpts) as
      | { animating?: boolean }
      | undefined
    controllerMTRef.current?.setFrame(decodedFrame, decodedOpts)
  }

  function setCornerRadiusOpMT(encodedRadius: unknown) {
    'main thread'
    const decodedRadius = decodeFromMT(encodedRadius) as
      | SheetCornerRadius
      | undefined
    controllerMTRef.current?.setCornerRadius(decodedRadius)
  }

  function getViewportSizeOpMT(): SheetViewportSize {
    'main thread'
    return controllerMTRef.current?.getViewportSize()
      ?? getLayoutViewportSizeFn()
  }

  function openSurfaceOpMT(encodedTarget: unknown) {
    'main thread'
    const target = decodeFromMT(encodedTarget) as number | undefined
    openSurfaceFn(target)
  }

  function settleSurfaceOpMT() {
    'main thread'
    return settleSurfaceFn()
  }

  function dragSurfaceOpMT() {
    'main thread'
    dragSurfaceFn()
  }

  function attachSheetOpMT(
    name: string | null,
    encodedStyleKey: unknown,
    nodeId: string,
    freshWrapper: boolean,
  ) {
    'main thread'
    const styleKey = decodeFromMT(encodedStyleKey) as string | undefined
    const el = name === null
      ? null
      : resolveElementMT(name, nodeId, freshWrapper)
    setSheetRefFn(el, styleKey)
  }

  function attachSurfaceOpMT(
    name: string | null,
    encodedStyleKey: unknown,
    nodeId: string,
    freshWrapper: boolean,
  ) {
    'main thread'
    const styleKey = decodeFromMT(encodedStyleKey) as string | undefined
    const el = name === null
      ? null
      : resolveElementMT(name, nodeId, freshWrapper)
    setSurfaceRefFn(el, styleKey)
  }

  function measureSurfaceOpMT(left: number, top: number) {
    'main thread'
    measureSurfaceFn(
      { detail: { left, top } } as MainThread.LayoutChangeEvent,
    )
  }

  function measureBodyParentOpMT(encodedRect: unknown) {
    'main thread'
    const rect = decodeFromMT(encodedRect) as
      | Partial<SheetLayoutRect>
      | undefined
    measureBodyParentFn(rect)
  }

  function attachBodyOpMT(
    name: string | null,
    encodedInsets: unknown,
    nodeId: string,
    freshWrapper: boolean,
  ) {
    'main thread'
    const insets = decodeFromMT(encodedInsets) as
      | SheetViewportInsets
      | undefined
    const el = name === null
      ? null
      : resolveElementMT(name, nodeId, freshWrapper)
    setBodyRefFn(el, insets)
  }

  function attachBodyClipOpMT(
    name: string | null,
    seededClipSize: number | null,
    encodedStyleKey: unknown,
    nodeId: string,
    freshWrapper: boolean,
  ) {
    'main thread'
    const styleKey = decodeFromMT(encodedStyleKey) as string | undefined
    const el = name === null
      ? null
      : resolveElementMT(name, nodeId, freshWrapper)
    setBodyClipRefFn(el, seededClipSize, styleKey)
  }

  function attachBodySlotOpMT(name: string | null, encodedStyleKey: unknown) {
    'main thread'
    const styleKey = decodeFromMT(encodedStyleKey) as string | undefined
    const el = name === null ? null : resolveElementMT(name, name, false)
    setBodySlotRefFn(el, styleKey)
  }

  function attachBodyIntrinsicOpMT(name: string | null) {
    'main thread'
    const el = name === null ? null : resolveElementMT(name, name, false)
    setBodyIntrinsicRefFn(el)
  }

  function measureBodyOpMT(encodedRect: unknown) {
    'main thread'
    const rect = decodeFromMT(encodedRect) as Partial<SheetLayoutRect>
    measureBodyFn(rect)
  }

  function measureIntrinsicBodyOpMT(encodedRect: unknown) {
    'main thread'
    const rect = decodeFromMT(encodedRect) as Partial<SheetLayoutRect>
    measureIntrinsicBodyFn(rect)
  }

  function hasFitBodyOpMT(): boolean {
    'main thread'
    return hasFitBodyFn()
  }

  return {
    mountInitialRefsMT,
    setPositionOpMT,
    clearPositionOpMT,
    setPositionAnimatingOpMT,
    setPresenceOpMT,
    setSheetSizeOpMT,
    setFrameOpMT,
    setCornerRadiusOpMT,
    getViewportSizeOpMT,
    openSurfaceOpMT,
    settleSurfaceOpMT,
    dragSurfaceOpMT,
    attachSheetOpMT,
    attachSurfaceOpMT,
    measureSurfaceOpMT,
    measureBodyParentOpMT,
    attachBodyOpMT,
    attachBodyClipOpMT,
    attachBodySlotOpMT,
    attachBodyIntrinsicOpMT,
    measureBodyOpMT,
    measureIntrinsicBodyOpMT,
    hasFitBodyOpMT,
  }
}

async function setup(
  frame: SheetSurfaceFrame | null = { insets: { bottom: 8 } },
  hasFitSnapPoint = false,
  resolvedSide: 'bottom' | 'right' | 'left' | 'top' = 'bottom',
  maxSnapSize = 800,
  enableRTL = false,
  initialCornerRadius?: SheetCornerRadius,
  fitMinSize?: number,
  fitMaxSize?: number,
) {
  cleanup()
  const initialFrame = frame ?? undefined
  const initialHorizontal = resolvedSide === 'left' || resolvedSide === 'right'
    ? null
    : resolveSurfaceHorizontalFrame(initialFrame, 1000, enableRTL)
  const initialBottom = resolvedSide === 'bottom'
    ? normalizeInset(initialFrame?.insets?.bottom)
    : 0
  const initialViewportHeight = resolvedSide === 'bottom'
    ? Math.min(maxSnapSize, Math.max(0, 1000 - initialBottom))
    : maxSnapSize

  const surfaceStyle: Record<string, string | null> = {
    ...(resolvedSide === 'bottom' || resolvedSide === 'top'
      ? { height: '1500px' }
      : {}),
  }
  const viewportStyle: Record<string, string | null> = hasFitSnapPoint
    ? {}
    : { height: `${initialViewportHeight}px` }
  const movingStyle: Record<string, string | null> = {
    ...(resolvedSide === 'bottom' || resolvedSide === 'top'
      ? {
        transform: `translate(${initialHorizontal?.left ?? 0}px, 0px)`,
        ...(initialHorizontal
          ? { width: `${initialHorizontal.width}px` }
          : {}),
      }
      : {}),
  }

  const stylesByTarget: Record<string, Record<string, string | null>> = {
    surface: surfaceStyle,
    viewport: viewportStyle,
    moving: movingStyle,
  }
  const spiesByTarget: Record<string, StyleSpy> = {}

  function getElementStyle(
    name: string,
    seed?: Record<string, string | null>,
  ): Record<string, string | null> {
    if (!stylesByTarget[name]) {
      stylesByTarget[name] = {}
    }
    if (seed) {
      Object.assign(stylesByTarget[name], seed)
    }
    return stylesByTarget[name]
  }

  function getElementSpy(name: string): StyleSpy {
    if (!spiesByTarget[name]) {
      const targetStyle = getElementStyle(name)
      spiesByTarget[name] = vi.fn((patch: StylePatch) => {
        Object.assign(targetStyle, patch)
      })
    }
    return spiesByTarget[name]
  }

  const surfaceSpy = getElementSpy('surface')
  const viewportSpy = getElementSpy('viewport')
  const movingSpy = getElementSpy('moving')

  function onStyleWrite(target: string, patch: StylePatch) {
    getElementSpy(target)(patch)
  }

  const initialProps: SurfaceHarnessProps = {
    activeFrame: initialFrame,
    activeRadius: initialCornerRadius,
    baseStyle: undefined,
    screenWidth: 1000,
    screenHeight: 1000,
    resolvedSide,
    enableRTL,
    maxSnapSize,
    hasFitSnapPoint,
    fitMinSize,
    fitMaxSize,
    onStyleWrite,
  }

  const { result, rerender } = renderHook(
    (hookProps: SurfaceHarnessProps) => useSurfaceHarness(hookProps),
    { initialProps },
  )

  await runOnMainThread(result.current.mountInitialRefsMT)()

  const setPositionMT = async (value: number) => {
    await runOnMainThread(result.current.setPositionOpMT)(value)
  }
  const clearPositionMT = async () => {
    await runOnMainThread(result.current.clearPositionOpMT)()
  }
  const setPositionAnimatingMT = async (animating: boolean) => {
    await runOnMainThread(result.current.setPositionAnimatingOpMT)(animating)
  }
  const setPresenceMT = async (nextState: PresenceState) => {
    await runOnMainThread(result.current.setPresenceOpMT)(nextState)
  }
  const setSheetSizeMT = async (nextSize: number) => {
    await runOnMainThread(result.current.setSheetSizeOpMT)(nextSize)
  }
  const setFrameMT = async (
    f: SheetSurfaceFrame,
    opts?: { animating?: boolean },
  ) => {
    await runOnMainThread(result.current.setFrameOpMT)(
      encodeForMT(f),
      encodeForMT(opts),
    )
  }
  const setCornerRadiusMT = async (r: SheetCornerRadius | undefined) => {
    await runOnMainThread(result.current.setCornerRadiusOpMT)(encodeForMT(r))
  }
  const getViewportSizeMT = async (): Promise<SheetViewportSize> => {
    return runOnMainThread(result.current.getViewportSizeOpMT)()
  }
  const openSurfaceMT = async (entryTargetSize?: number) => {
    await runOnMainThread(result.current.openSurfaceOpMT)(
      encodeForMT(entryTargetSize),
    )
  }
  const settleSurfaceMT = async () => {
    return runOnMainThread(result.current.settleSurfaceOpMT)()
  }
  const dragSurfaceMT = async () => {
    await runOnMainThread(result.current.dragSurfaceOpMT)()
  }
  const attachSheetMT = async (
    name: string | null,
    renderedStyleKey?: string,
    options?: AttachElementOptions,
  ) => {
    await runOnMainThread(result.current.attachSheetOpMT)(
      name,
      encodeForMT(renderedStyleKey),
      options?.nodeId ?? name ?? '',
      options?.freshWrapper ?? false,
    )
  }
  const attachSurfaceMT = async (
    name: string | null,
    renderedStyleKey?: string,
    options?: AttachElementOptions,
  ) => {
    await runOnMainThread(result.current.attachSurfaceOpMT)(
      name,
      encodeForMT(renderedStyleKey),
      options?.nodeId ?? name ?? '',
      options?.freshWrapper ?? false,
    )
  }
  const measureSurfaceMT = async (rect: { left: number, top: number }) => {
    await runOnMainThread(result.current.measureSurfaceOpMT)(
      rect.left,
      rect.top,
    )
  }
  const measureBodyParentMT = async (rect?: Partial<SheetLayoutRect>) => {
    await runOnMainThread(result.current.measureBodyParentOpMT)(
      encodeForMT(rect),
    )
  }

  const bodyContext = {
    attachBodyMT: async (
      name: string | null,
      insets?: SheetViewportInsets,
      options?: AttachElementOptions,
    ) => {
      await runOnMainThread(result.current.attachBodyOpMT)(
        name,
        encodeForMT(insets),
        options?.nodeId ?? name ?? '',
        options?.freshWrapper ?? false,
      )
    },
    attachBodyClipMT: async (
      name: string | null,
      seededClipSize: number | null = null,
      clipStyleKey?: string,
      options?: AttachElementOptions,
    ) => {
      await runOnMainThread(result.current.attachBodyClipOpMT)(
        name,
        seededClipSize,
        encodeForMT(clipStyleKey),
        options?.nodeId ?? name ?? '',
        options?.freshWrapper ?? false,
      )
    },
    attachBodySlotMT: async (name: string | null, slotStyleKey?: string) => {
      await runOnMainThread(result.current.attachBodySlotOpMT)(
        name,
        encodeForMT(slotStyleKey),
      )
    },
    attachBodyIntrinsicMT: async (name: string | null) => {
      await runOnMainThread(result.current.attachBodyIntrinsicOpMT)(name)
    },
    measureBodyMT: async (rect: Partial<SheetLayoutRect>) => {
      await runOnMainThread(result.current.measureBodyOpMT)(encodeForMT(rect))
    },
    measureIntrinsicBodyMT: async (rect: Partial<SheetLayoutRect>) => {
      await runOnMainThread(result.current.measureIntrinsicBodyOpMT)(
        encodeForMT(rect),
      )
    },
    hasFitBodyMT: async (): Promise<boolean> => {
      return runOnMainThread(result.current.hasFitBodyOpMT)()
    },
  }

  async function render(
    nextFrame: SheetSurfaceFrame | undefined = initialFrame,
    cornerRadius: SheetCornerRadius | undefined = initialCornerRadius,
    baseStyle?: SheetContentProps['style'],
    screenWidth = 1000,
    screenHeight = 1000,
    controlled?: {
      frame?: SheetSurfaceFrame
      cornerRadius?: SheetCornerRadius
    },
  ) {
    const activeFrame = controlled?.frame ?? nextFrame
    const activeRadius = controlled?.cornerRadius ?? cornerRadius
    await act(async () => {
      rerender({
        activeFrame,
        activeRadius,
        baseStyle,
        screenWidth,
        screenHeight,
        resolvedSide,
        enableRTL,
        maxSnapSize,
        hasFitSnapPoint,
        fitMinSize,
        fitMaxSize,
        onStyleWrite,
      })
      await Promise.resolve()
    })
    return {
      setFrameMT,
      setCornerRadiusMT,
      getViewportSizeMT,
      openSurfaceMT,
      settleSurfaceMT,
      dragSurfaceMT,
      bodyContext,
    }
  }

  return {
    render,
    setPositionMT,
    clearPositionMT,
    setPositionAnimatingMT,
    setPresenceMT,
    setSheetSizeMT,
    setFrameMT,
    setCornerRadiusMT,
    getViewportSizeMT,
    openSurfaceMT,
    settleSurfaceMT,
    dragSurfaceMT,
    attachSheetMT,
    attachSurfaceMT,
    measureSurfaceMT,
    measureBodyParentMT,
    bodyContext,
    getElementStyle,
    getElementSpy,
    surfaceStyle,
    viewportStyle,
    movingStyle,
    surfaceSpy,
    viewportSpy,
    movingSpy,
  }
}

interface DynamicFitHarnessProps {
  fitMode: boolean
  onStyleWrite: (target: string, patch: StylePatch) => void
}

function useDynamicFitHarness({
  fitMode,
  onStyleWrite,
}: DynamicFitHarnessProps) {
  const pos = useMotionValueRef(400)
  const pres = useMainThreadRef<PresenceState>(PresenceState.Entered)
  const sizeRef = useMainThreadRef<number>(800)
  const elementsMTRef = useMainThreadRef<Record<string, MainThread.Element>>({})

  function initialSize() {
    'main thread'
    return 400
  }

  const layout = useSheetSurfaceLayout({
    position: pos,
    presence: pres,
    resolvedSide: 'bottom',
    enableRTL: false,
    screenHeight: 1000,
    screenWidth: 1000,
    allowOverDrag: false,
    sheetSizeMTRef: sizeRef,
    maxSnapSize: fitMode ? 0 : 800,
    hasFitSnapPoint: fitMode,
    fitMinSize: fitMode ? 200 : undefined,
    fitMaxSize: fitMode ? 500 : undefined,
    initialSize,
    initialSnap: 0,
  })
  const firstBody = useSheetBodyInsets({
    resolvedSide: 'bottom',
    enableRTL: false,
    screenWidth: 1000,
    screenHeight: 1000,
    maxSnapSize: fitMode ? 0 : 800,
    hasFitSnapPoint: fitMode,
    fitMinSize: fitMode ? 200 : undefined,
    fitMaxSize: fitMode ? 500 : undefined,
    hubMTRef: layout.bodyContext.hubMTRef,
  })
  const secondBody = useSheetBodyInsets({
    resolvedSide: 'bottom',
    enableRTL: false,
    screenWidth: 1000,
    screenHeight: 1000,
    maxSnapSize: fitMode ? 0 : 800,
    hasFitSnapPoint: fitMode,
    hubMTRef: layout.bodyContext.hubMTRef,
  })

  const hubMTRef = layout.bodyHubMTRef
  const measureParentFn = layout.measureBodyParentMT
  const setFirstSlotFn = firstBody.setBodySlotMTRef
  const setFirstClipFn = firstBody.setBodyClipMTRef
  const setFirstBodyFn = firstBody.setBodyMTRef
  const measureFirstBodyFn = firstBody.measureBodyMT
  const measureFirstIntrinsicFn = firstBody.measureIntrinsicBodyMT
  const setSecondBodyFn = secondBody.setBodyMTRef

  function getElMT(name: string): MainThread.Element {
    'main thread'
    const existing = elementsMTRef.current[name]
    if (existing) return existing
    const reportStyle = runOnBackground(onStyleWrite)
    const created = {
      setStyleProperties: (patch: StylePatch) => {
        reportStyle(name, patch)
      },
    } as unknown as MainThread.Element
    elementsMTRef.current[name] = created
    return created
  }

  function attachAndMeasureFirstPassMT(): number {
    'main thread'
    setFirstSlotFn(getElMT('slot'))
    setFirstClipFn(getElMT('clip'))
    setFirstBodyFn(getElMT('body'), { bottom: 34 })
    setSecondBodyFn(getElMT('secondBody'), { top: 40 })
    const count = hubMTRef.current.subscribers.length
    measureParentFn({ left: 0, top: 0, width: 1000, height: 0 })
    measureFirstBodyFn({ left: 0, top: 0, width: 1000, height: 0 })
    measureFirstIntrinsicFn({ width: 1000, height: 120 })
    return count
  }

  function detachAllBodiesMT(): number {
    'main thread'
    setFirstSlotFn(null)
    setFirstClipFn(null)
    setFirstBodyFn(null, undefined)
    setSecondBodyFn(null, undefined)
    return hubMTRef.current.subscribers.length
  }

  return {
    attachAndMeasureFirstPassMT,
    detachAllBodiesMT,
  }
}

describe('Sheet surface geometry', () => {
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

  it('preserves extended attached coverage with zero mount/drag layout writes and no empty-object mode trap', async () => {
    const {
      setPositionMT,
      movingStyle,
      surfaceStyle,
      viewportStyle,
      surfaceSpy,
      viewportSpy,
      setFrameMT,
      setCornerRadiusMT,
    } = await setup(null)
    assertNoLayoutWrites(surfaceSpy)
    assertNoLayoutWrites(viewportSpy)
    expect(surfaceStyle.height).toBe('1500px')
    expect(surfaceStyle.transform).toBe('translateY(1100px)')
    expect(movingStyle.transform).toBe('translate(0px, -1500px)')
    expect(movingStyle.overflow).toBe('hidden')
    expect(viewportStyle.height).toBe('800px')
    surfaceSpy.mockClear()
    await setPositionMT(850)
    assertNoLayoutWrites(surfaceSpy)
    assertNoLayoutWrites(viewportSpy)
    expect(surfaceStyle.height).toBe('1500px')
    expect(surfaceStyle.transform).toBe('translateY(650px)')
    expect(movingStyle.transform).toBe('translate(0px, -1500px)')

    // Explicit zero insets and zero radius stay on the same continuous window without a ±1500px flip.
    await setFrameMT({ insets: { bottom: 0 } })
    await setCornerRadiusMT(0)
    expect(movingStyle.overflow).toBe('hidden')
    expect(movingStyle.transform).toBe('translate(0px, -1500px)')
    expect(surfaceStyle.transform).toBe('translateY(650px)')
    expect(surfaceStyle['border-bottom-left-radius']).toBe('0px')
    expect(surfaceStyle['border-bottom-right-radius']).toBe('0px')
  })

  it.each([undefined, 0, 24])(
    'keeps panel and viewport geometry independent of the radius and uses MoverView overflow + dual-translate clipping (%s)',
    async radius => {
      const {
        setPositionMT,
        surfaceStyle,
        viewportStyle,
        movingStyle,
        movingSpy,
        viewportSpy,
      } = await setup(
        { insets: { bottom: 8 } },
        false,
        'bottom',
        800,
        false,
        radius,
      )

      assertNoLayoutWrites(movingSpy)
      assertNoLayoutWrites(viewportSpy)
      expect(movingStyle.transform).toBe('translate(0px, -1508px)')
      expect(movingStyle.overflow).toBe('hidden')
      expect(surfaceStyle.height).toBe('1500px')
      expect(surfaceStyle.transform).toBe('translateY(1100px)')
      const expectedCorner = radius && radius > 0 ? `${radius}px` : undefined
      expect(movingStyle['border-bottom-right-radius']).toBe(expectedCorner)
      expect(movingStyle['border-bottom-left-radius']).toBe(expectedCorner)
      expect(movingStyle['border-top-left-radius']).toBe(expectedCorner)
      expect(movingStyle['border-top-right-radius']).toBe(expectedCorner)
      expect(viewportStyle.height).toBe('800px')

      movingSpy.mockClear()
      await setPositionMT(850)
      expect(movingSpy).not.toHaveBeenCalled()
      assertNoLayoutWrites(viewportSpy)
      expect(movingStyle.transform).toBe('translate(0px, -1508px)')
      expect(surfaceStyle.height).toBe('1500px')
      expect(surfaceStyle.transform).toBe('translateY(650px)')
      expect(viewportStyle.height).toBe('800px')

      await setPositionMT(1000)
      expect(movingStyle.transform).toBe('translate(0px, -1508px)')
      expect(surfaceStyle.transform).toBe('translateY(508px)')
      expect(viewportStyle.height).toBe('800px')
    },
  )

  it('replaces corner updates so omitted or null corners restore CSS', async () => {
    const { render, surfaceStyle, movingStyle } = await setup()
    const baseStyle = { borderTopLeftRadius: '12rpx' }
    const { setCornerRadiusMT, setFrameMT } = await render(
      { insets: { bottom: 8 } },
      undefined,
      baseStyle,
    )
    await setCornerRadiusMT({ topLeft: 20, bottomRight: 12, bottomLeft: 24 })
    expect(surfaceStyle).toMatchObject({
      'border-top-left-radius': '20px',
      transform: 'translateY(1100px)',
    })
    expect(surfaceStyle).not.toHaveProperty('border-top-right-radius')
    expect(movingStyle).toMatchObject({
      overflow: 'hidden',
      'border-top-left-radius': '0px',
      'border-top-right-radius': '0px',
      'border-bottom-right-radius': '12px',
      'border-bottom-left-radius': '24px',
    })

    // Replace semantics: omitted topLeft restores baseStyle while specified bottom corners update.
    await setCornerRadiusMT({ bottomRight: 12, bottomLeft: 18 })
    expect(surfaceStyle['border-top-left-radius']).toBe('12rpx')
    expect(movingStyle).toMatchObject({
      'border-bottom-right-radius': '12px',
      'border-bottom-left-radius': '18px',
    })

    // Explicit null also restores topLeft to baseStyle.
    await setCornerRadiusMT({ topLeft: 20, bottomRight: 12, bottomLeft: 18 })
    await setCornerRadiusMT({ topLeft: null, bottomRight: 12, bottomLeft: 18 })
    expect(surfaceStyle['border-top-left-radius']).toBe('12rpx')
    expect(movingStyle).toMatchObject({
      'border-bottom-right-radius': '12px',
      'border-bottom-left-radius': '18px',
    })

    // Undefined resets corners to CSS while keeping continuous vertical clipping (`overflow: hidden` + dual translate).
    await setCornerRadiusMT(undefined)
    expect(movingStyle.overflow).toBe('hidden')
    expect(movingStyle['border-bottom-right-radius']).toBe('0px')
    await setFrameMT({ insets: { bottom: 0 } })
    expect(movingStyle.overflow).toBe('hidden')
    expect(movingStyle.transform).toBe('translate(0px, -1500px)')
    expect(surfaceStyle.transform).toBe('translateY(1100px)')
  })

  it('clears a corner explicitly set to null or omitted without inline CSS so class styles can apply', async () => {
    const { setCornerRadiusMT, surfaceStyle } = await setup()
    await setCornerRadiusMT({ topLeft: 20, topRight: 18 })
    expect(surfaceStyle['border-top-left-radius']).toBe('20px')

    await setCornerRadiusMT({ topLeft: null, topRight: 18 })
    expect(surfaceStyle['border-top-left-radius']).toBeNull()
    expect(surfaceStyle['border-top-right-radius']).toBe('18px')
  })

  it.each([false, true])(
    'uses a stable body height with zero layout writes during vertical drag (floating %s)',
    async floating => {
      const {
        setPositionMT,
        bodyContext,
        measureBodyParentMT,
        getElementSpy,
      } = await setup(
        floating ? { insets: { bottom: 8 } } : null,
        false,
        'bottom',
        1000,
      )
      const writeBody = getElementSpy('body')
      const writeClip = getElementSpy('clip')
      await bodyContext.attachBodyClipMT('clip')
      await bodyContext.attachBodyMT('body', { top: 82, bottom: 40 })
      const parentHeight = floating ? 992 : 1000
      await measureBodyParentMT({ width: 1000, height: parentHeight })
      await bodyContext.measureBodyMT({
        top: 24,
        width: 1000,
        height: parentHeight - 24,
      })
      expect(writeClip).toHaveBeenLastCalledWith({
        height: '878px',
        transform: floating ? 'translateY(-534px)' : 'translateY(-542px)',
      })
      writeBody.mockClear()
      writeClip.mockClear()
      await setPositionMT(900)
      await setPositionMT(950)
      await setPositionMT(1000)
      assertNoLayoutWrites(writeClip)
      assertNoLayoutWrites(writeBody)
      expect(writeClip.mock.calls.flat()).toEqual([
        { transform: floating ? 'translateY(-34px)' : 'translateY(-42px)' },
        { transform: floating ? 'translateY(16px)' : 'translateY(8px)' },
        { transform: 'translateY(58px)' },
      ])
      expect(writeBody.mock.calls.flat()).toEqual([
        { transform: floating ? 'translateY(34px)' : 'translateY(42px)' },
        { transform: 'translateY(0px)' },
      ])
    },
  )

  it('protects vertical edges of a top sheet using transform + clip with zero layout writes during drag', async () => {
    const {
      setPositionMT,
      bodyContext,
      measureBodyParentMT,
      getElementSpy,
    } = await setup(null, false, 'top', 1000)
    const writeBody = getElementSpy('body')
    const writeClip = getElementSpy('clip')
    await bodyContext.attachBodyClipMT('clip')
    await bodyContext.attachBodyMT('body', { top: 60, bottom: 40 })
    await measureBodyParentMT({ left: 0, top: 0, width: 1000, height: 1000 })
    await bodyContext.measureBodyMT({
      left: 0,
      top: 0,
      width: 1000,
      height: 1000,
    })
    writeBody.mockClear()
    writeClip.mockClear()
    await setPositionMT(500)
    await setPositionMT(800)
    await setPositionMT(1000)
    assertNoLayoutWrites(writeClip)
    assertNoLayoutWrites(writeBody)
    expect(writeClip).toHaveBeenLastCalledWith({
      transform: 'translateY(60px)',
    })
    expect(writeBody).toHaveBeenLastCalledWith({
      transform: 'translateY(0px)',
    })
  })

  it.each(['right', 'left'] as const)(
    'protects horizontal edges of a %s drawer using transform + clip with zero layout writes during drag',
    async side => {
      const {
        setPositionMT,
        bodyContext,
        measureBodyParentMT,
        getElementSpy,
      } = await setup(null, false, side)
      const writeBody = getElementSpy('body')
      const writeClip = getElementSpy('clip')
      await bodyContext.attachBodyClipMT('clip')
      await bodyContext.attachBodyMT('body', {
        top: 20,
        left: 250,
        right: 250,
      })
      await measureBodyParentMT({ left: 0, top: 0, width: 800, height: 1000 })
      await bodyContext.measureBodyMT({
        left: 0,
        top: 0,
        width: 800,
        height: 1000,
      })
      expect(writeClip).toHaveBeenLastCalledWith({
        width: '500px',
        transform: side === 'right'
          ? 'translateX(-350px)'
          : 'translateX(300px)',
      })
      expect(writeBody).toHaveBeenLastCalledWith({
        top: '20px',
        bottom: '0px',
        transform: 'translateX(350px)',
      })

      writeBody.mockClear()
      writeClip.mockClear()
      await setPositionMT(600)
      await setPositionMT(800)
      assertNoLayoutWrites(writeClip)
      assertNoLayoutWrites(writeBody)
      expect(writeClip).toHaveBeenLastCalledWith({
        transform: side === 'right' ? 'translateX(50px)' : 'translateX(250px)',
      })
      expect(writeBody).toHaveBeenLastCalledWith({
        transform: 'translateX(0px)',
      })
    },
  )

  it('resolves logical start/end body insets with enableRTL', async () => {
    const { bodyContext, measureBodyParentMT, getElementSpy } = await setup(
      null,
      false,
      'bottom',
      1000,
      true,
    )
    const writeBody = getElementSpy('body')
    await bodyContext.attachBodyClipMT('clip')
    await bodyContext.attachBodyMT('body', { start: 60, end: 20 })
    await measureBodyParentMT({ left: 0, top: 0, width: 1000, height: 1000 })
    await bodyContext.measureBodyMT({
      left: 0,
      top: 0,
      width: 1000,
      height: 1000,
    })
    expect(writeBody).toHaveBeenLastCalledWith(
      expect.objectContaining({ left: '20px', right: '60px' }),
    )
  })

  it('uses a shared layout frame when a side sheet is offset inside its pane', async () => {
    const {
      bodyContext,
      measureBodyParentMT,
      measureSurfaceMT,
      setPositionMT,
      getElementSpy,
    } = await setup(null, false, 'right')
    const write = getElementSpy('body')
    await bodyContext.attachBodyClipMT('clip')
    await bodyContext.attachBodyMT('body', { top: 86, bottom: 24 })
    await measureSurfaceMT({ left: 0, top: 0 })
    await measureBodyParentMT({ left: 0, top: 0, width: 800, height: 1000 })
    await bodyContext.measureBodyMT({
      left: 0,
      top: 24,
      width: 800,
      height: 976,
    })
    expect(write).toHaveBeenLastCalledWith({
      top: '62px',
      bottom: '24px',
      transform: 'translateX(0px)',
    })
    write.mockClear()
    await setPositionMT(800)
    expect(write).not.toHaveBeenCalled()
    await measureSurfaceMT({ left: 0, top: 100 })
    await measureBodyParentMT({ left: 0, top: 100, width: 800, height: 1000 })
    await bodyContext.measureBodyMT({
      left: 0,
      top: 124,
      width: 800,
      height: 976,
    })
    expect(write).toHaveBeenLastCalledWith({
      top: '0px',
      bottom: '124px',
    })
  })

  it('clamps SheetBody horizontally in the same tick as setFrameMT with zero second-pass layout writes', async () => {
    const {
      setFrameMT,
      bodyContext,
      measureSurfaceMT,
      measureBodyParentMT,
      movingStyle,
      movingSpy,
      getElementSpy,
    } = await setup(
      { insets: { left: 168, right: 168, bottom: 8 } },
      false,
      'bottom',
      1000,
      false,
    )
    const writeBody = getElementSpy('body')
    await bodyContext.attachBodyClipMT('clip')
    await bodyContext.attachBodyMT('body', { top: 64, right: 84 })
    await measureBodyParentMT({ left: 0, top: 0, width: 664, height: 1000 })
    await bodyContext.measureBodyMT({
      left: 0,
      top: 24,
      width: 664,
      height: 976,
    })
    writeBody.mockClear()
    movingSpy.mockClear()

    // Widen to right=20 (overlaps 84px right safe area by 64px) on MT.
    await setFrameMT({ insets: { left: 20, right: 20, bottom: 2 } })
    expect(movingSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        width: '960px',
      }),
    )
    expect(movingStyle.transform).toBe('translate(20px, -1502px)')
    // SheetBody receives exact right='64px' in the SAME tick before layout!
    expect(writeBody).toHaveBeenCalledWith(
      expect.objectContaining({ left: '0px', right: '64px' }),
    )

    // When native layoutchange events arrive after the single layout pass,
    // SheetBody must NOT trigger a second layout write!
    writeBody.mockClear()
    await measureSurfaceMT({ left: 0, top: 0 })
    await measureBodyParentMT({ left: 0, top: 0, width: 960, height: 1000 })
    await bodyContext.measureBodyMT({
      left: 0,
      top: 24,
      width: 960,
      height: 976,
    })
    assertNoLayoutWrites(writeBody)
  })

  it('performs zero mover/viewport layout writes across enter, exit, settle, and animated bottom transitions', async () => {
    const {
      setPositionMT,
      setPresenceMT,
      surfaceStyle,
      surfaceSpy,
      movingStyle,
      movingSpy,
      viewportSpy,
      setFrameMT,
      setCornerRadiusMT,
      settleSurfaceMT,
    } = await setup({ insets: { bottom: 8 } }, false, 'bottom', 1000, false, 24)
    const initialSurfaceTransform = surfaceStyle.transform
    assertNoLayoutWrites(movingSpy)

    // Leave animation: mover smoothly reaches bottom=0 with ZERO layout writes.
    await setPresenceMT(PresenceState.Leaving)
    await setPositionMT(200)
    await setPositionMT(100)
    await setPositionMT(50)
    await setPositionMT(0)
    assertNoLayoutWrites(movingSpy)
    assertNoLayoutWrites(viewportSpy)
    expect(movingStyle.transform).toBe('translate(0px, -1100px)')
    expect(surfaceStyle.transform).toBe(initialSurfaceTransform)

    // Enter animation: ZERO mover layout writes while rising above the bottom gap.
    await setPresenceMT(PresenceState.Entering)
    await setPositionMT(100)
    expect(movingStyle.transform).toBe('translate(0px, -1202px)')
    await setPositionMT(200)
    expect(movingStyle.transform).toBe('translate(0px, -1304px)')
    await setPositionMT(400)
    expect(movingStyle.transform).toBe('translate(0px, -1508px)')
    assertNoLayoutWrites(movingSpy)

    // On settle: ZERO mover layout writes; mover transform is already aligned.
    await setPresenceMT(PresenceState.Entered)
    movingSpy.mockClear()
    await settleSurfaceMT()
    assertNoLayoutWrites(movingSpy)
    expect(movingStyle.transform).toBe('translate(0px, -1508px)')

    // Animated bottom gap + cornerRadius via controller (8 -> 0): ZERO mover/viewport layout.
    surfaceSpy.mockClear()
    movingSpy.mockClear()
    viewportSpy.mockClear()
    await setFrameMT({ insets: { bottom: 6 } }, { animating: true })
    await setCornerRadiusMT(18)
    await setFrameMT({ insets: { bottom: 4 } }, { animating: true })
    await setCornerRadiusMT(12)
    await setFrameMT({ insets: { bottom: 2 } }, { animating: true })
    await setCornerRadiusMT(6)
    await setFrameMT({ insets: { bottom: 0 } }, { animating: true })
    await setCornerRadiusMT(0)
    assertNoLayoutWrites(movingSpy)
    assertNoLayoutWrites(viewportSpy)
    expect(movingStyle.overflow).toBe('hidden')
    expect(surfaceStyle.transform).toBe('translateY(1100px)')
    expect(movingStyle.transform).toBe('translate(0px, -1500px)')
    await setFrameMT({ insets: { bottom: 0 } })
    assertNoLayoutWrites(movingSpy)
  })

  it('allows native refs to attach before the motion value is initialized', async () => {
    const { clearPositionMT, attachSurfaceMT } = await setup()
    await clearPositionMT()
    await expect(attachSurfaceMT('lateSurface')).resolves.toBeUndefined()
  })

  it('preserves the controller frame on resize and uses updated opening values on reopen', async () => {
    const {
      setFrameMT,
      setCornerRadiusMT,
      render,
      surfaceStyle,
      movingStyle,
      setPresenceMT,
    } = await setup(
      { insets: { left: 120, right: 120, bottom: 8 } },
      false,
      'bottom',
      800,
      false,
    )
    await setFrameMT({ insets: { left: 20, right: 20, bottom: 2 } })
    await setCornerRadiusMT(6)
    const { openSurfaceMT } = await render(
      { insets: { left: 60, right: 80, bottom: 12 } },
      16,
      undefined,
      900,
    )
    expect(movingStyle).toMatchObject({
      transform: 'translate(20px, -1502px)',
      width: '860px',
    })
    expect(surfaceStyle).toMatchObject({
      'border-top-left-radius': '6px',
    })

    await setPresenceMT(PresenceState.Left)
    await openSurfaceMT()
    expect(movingStyle).toMatchObject({
      transform: 'translate(60px, -1512px)',
      width: '760px',
    })
    expect(surfaceStyle).toMatchObject({
      'border-top-left-radius': '16px',
    })
  })

  it('settles viewport height immediately on one-shot setFrame and defers while animating', async () => {
    const {
      setPositionAnimatingMT,
      setFrameMT,
      settleSurfaceMT,
      movingStyle,
      movingSpy,
      viewportStyle,
    } = await setup({ insets: { bottom: 0 } }, false, 'bottom', 1000, false)

    // Animated frames update mover transform immediately while deferring viewport layout bounds.
    await setFrameMT({ insets: { bottom: 3 } }, { animating: true })
    await settleSurfaceMT()
    expect(movingStyle.transform).toBe('translate(0px, -1503px)')
    expect(viewportStyle.height).toBe('1000px')
    await setFrameMT({ insets: { bottom: 8 } }, { animating: true })
    expect(movingStyle.transform).toBe('translate(0px, -1508px)')
    expect(viewportStyle.height).toBe('1000px')
    await setFrameMT({ insets: { bottom: 8 } })
    expect(movingStyle.transform).toBe('translate(0px, -1508px)')
    expect(viewportStyle.height).toBe('992px')

    // One-shot update settles immediately when position is idle without jumping across coordinate modes.
    await setFrameMT({ insets: { bottom: 0 } })
    expect(movingStyle.transform).toBe('translate(0px, -1500px)')
    expect(viewportStyle.height).toBe('1000px')

    // Mid-snap updates defer viewport layout writes until the vertical snap settles.
    await setPositionAnimatingMT(true)
    await setFrameMT({ insets: { bottom: 8 } })
    expect(movingStyle.transform).toBe('translate(0px, -1508px)')
    expect(viewportStyle.height).toBe('1000px')
    await setPositionAnimatingMT(false)
    await settleSurfaceMT()
    expect(movingStyle.transform).toBe('translate(0px, -1508px)')
    expect(viewportStyle.height).toBe('992px')
    assertNoLayoutWrites(movingSpy)
  })

  it('clears horizontal offset and restores baseWidth when reopening without horizontal frame', async () => {
    const { render, movingStyle, setPresenceMT } = await setup(
      { insets: { left: 20, right: 20 } },
      false,
      'bottom',
      800,
      false,
    )
    expect(movingStyle.transform).toBe('translate(20px, -1500px)')
    expect(movingStyle.width).toBe('960px')

    const { openSurfaceMT } = await render({}, undefined, undefined, 1000)
    await setPresenceMT(PresenceState.Left)
    await openSurfaceMT()
    expect(movingStyle.width).toBe('100%')
    expect(movingStyle.transform).toBe('translate(0px, -1500px)')
  })

  it('does not constrain intrinsic fit measurement with the animated viewport', async () => {
    const { setPositionMT, viewportStyle } = await setup(
      { insets: { bottom: 8 } },
      true,
    )
    await setPositionMT(450)
    expect(viewportStyle).toEqual({})
  })

  it.each([-8, Number.NaN, Number.POSITIVE_INFINITY])(
    'normalizes invalid gaps: %s',
    async gap => {
      const { movingStyle, movingSpy, surfaceStyle } = await setup({
        insets: { bottom: gap },
      })
      expect(movingStyle.transform).toBe('translate(0px, -1500px)')
      expect(movingStyle.overflow).toBe('hidden')
      expect(surfaceStyle.transform).toBe('translateY(1100px)')
      assertNoLayoutWrites(movingSpy)
    },
  )

  it('resets SheetBody surfaceOriginLeft immediately when reopening without horizontal insets', async () => {
    const {
      render,
      measureSurfaceMT,
      measureBodyParentMT,
      bodyContext,
      setPresenceMT,
      getElementSpy,
    } = await setup(
      { insets: { left: 68, right: 68, bottom: 8 } },
      false,
      'bottom',
      800,
      false,
    )
    const writeBody = getElementSpy('body')
    await bodyContext.attachBodyClipMT('clip')
    await bodyContext.attachBodyMT('body', { top: 40, left: 40, right: 40 })
    await measureSurfaceMT({ left: 68, top: 0 })
    await measureBodyParentMT({ left: 0, top: 0, width: 864, height: 992 })
    await bodyContext.measureBodyMT({
      left: 0,
      top: 24,
      width: 864,
      height: 968,
    })
    // With 68px outer insets, left/right safe-area overlap is 0 so no redundant left/right layout write occurs.
    assertNoLayoutWrites(writeBody)

    writeBody.mockClear()
    const { openSurfaceMT } = await render(
      { insets: { bottom: 0 } },
      undefined,
      undefined,
      1000,
    )
    await setPresenceMT(PresenceState.Left)
    await openSurfaceMT()
    await measureBodyParentMT({ left: 0, top: 0, width: 1000, height: 1000 })
    await bodyContext.measureBodyMT({
      left: 0,
      top: 24,
      width: 1000,
      height: 976,
    })
    expect(writeBody).toHaveBeenLastCalledWith(
      expect.objectContaining({ left: '40px', right: '40px' }),
    )
  })

  it('preserves horizontalPadding when child measureBodyMT arrives before parent during setFrame shrink', async () => {
    const {
      setFrameMT,
      bodyContext,
      measureSurfaceMT,
      measureBodyParentMT,
      getElementSpy,
    } = await setup(
      { insets: { left: 20, right: 20, bottom: 0 } },
      false,
      'bottom',
      1000,
      false,
    )
    const writeBody = getElementSpy('body')
    await bodyContext.attachBodyClipMT('clip')
    await bodyContext.attachBodyMT('body', { top: 40, right: 84 })
    // Surface width 960, child body has 20px inner padding -> outer width 940 (horizontalPadding = 20).
    await measureSurfaceMT({ left: 20, top: 0 })
    await measureBodyParentMT({ left: 0, top: 0, width: 960, height: 1000 })
    await bodyContext.measureBodyMT({
      left: 10,
      top: 24,
      width: 940,
      height: 976,
    })

    // Shrink surface width 960 -> 664; child layout arrives before parent layout.
    await setFrameMT({ insets: { left: 168, right: 168, bottom: 8 } })
    await bodyContext.measureBodyMT({
      left: 10,
      top: 24,
      width: 644,
      height: 968,
    })
    await measureBodyParentMT({ left: 0, top: 0, width: 664, height: 992 })
    writeBody.mockClear()

    // Now widen back 664 -> 960: horizontalPadding (20) is preserved so outer
    // width is 940 at left=20+10=30 (right edge at 970, 30px from screen right
    // -> 84 - 30 = 54px right inset instead of 64px or 74px).
    await setFrameMT({ insets: { left: 20, right: 20, bottom: 0 } })
    expect(writeBody).toHaveBeenCalledWith(
      expect.objectContaining({ left: '0px', right: '54px' }),
    )
  })

  it('does not skew right SheetBody safe-area clamping when unapplied initialFrame.insets.right is passed', async () => {
    const rightSetup = await setup(
      { insets: { right: 20 } },
      false,
      'right',
      800,
      false,
    )
    const rightClipStyle = rightSetup.getElementStyle('clip')
    await rightSetup.bodyContext.attachBodyClipMT('clip')
    await rightSetup.bodyContext.attachBodyMT('body', { right: 250 })
    await rightSetup.measureBodyParentMT({
      left: 0,
      top: 0,
      width: 800,
      height: 1000,
    })
    await rightSetup.bodyContext.measureBodyMT({
      left: 0,
      top: 0,
      width: 800,
      height: 1000,
    })
    expect(rightClipStyle.width).toBe('550px')
  })

  it('resolves maxWidth within insets on wide, narrow, and asymmetric viewports', async () => {
    const wide = await setup({
      insets: { left: 16, right: 16, bottom: 8 },
      maxWidth: 664,
    })
    expect(wide.movingStyle.transform).toBe('translate(168px, -1508px)')
    expect(wide.movingStyle.width).toBe('664px')

    // Narrow viewport clamps to available width inside insets.
    await wide.render(
      { insets: { left: 16, right: 16, bottom: 8 }, maxWidth: 664 },
      undefined,
      undefined,
      500,
    )
    expect(wide.movingStyle.transform).toBe('translate(16px, -1508px)')
    expect(wide.movingStyle.width).toBe('468px')

    // Asymmetric corridor [60, 992] centers 664px inside the corridor, not [0, 1000].
    await wide.setFrameMT({
      insets: { left: 60, right: 8, bottom: 8 },
      maxWidth: 664,
    })
    await wide.render(
      { insets: { left: 60, right: 8, bottom: 8 }, maxWidth: 664 },
      undefined,
      undefined,
      1000,
    )
    expect(wide.movingStyle.transform).toBe('translate(194px, -1508px)')
    expect(wide.movingStyle.width).toBe('664px')
  })

  it('resolves percentage width and maxWidth against viewport width and clamps to available', async () => {
    const pct = await setup({ width: '80%', insets: { bottom: 8 } })
    expect(pct.movingStyle.transform).toBe('translate(100px, -1508px)')
    expect(pct.movingStyle.width).toBe('800px')

    // Clamps percentage width to the safe corridor inside insets.
    await pct.setFrameMT({ width: '90%', insets: { left: 100, right: 100 } })
    expect(pct.movingStyle.transform).toBe('translate(100px, -1500px)')
    expect(pct.movingStyle.width).toBe('800px')

    // Percentage maxWidth limits panel width when larger than insets allow.
    await pct.setFrameMT({ maxWidth: '50%', insets: { left: 20, right: 20 } })
    expect(pct.movingStyle.transform).toBe('translate(250px, -1500px)')
    expect(pct.movingStyle.width).toBe('500px')

    // Explicitly passing 100% fills the available corridor.
    await pct.setFrameMT({ width: '100%' })
    expect(pct.movingStyle.transform).toBe('translate(0px, -1500px)')
    expect(pct.movingStyle.width).toBe('1000px')
  })

  it('distributes leftover slack according to align for LTR and enableRTL', async () => {
    const ltr = await setup(
      { insets: { left: 20, right: 40 }, width: 500, align: 'start' },
      false,
      'bottom',
      800,
      false,
    )
    expect(ltr.movingStyle.transform).toBe('translate(20px, -1500px)')
    expect(ltr.movingStyle.width).toBe('500px')

    ltr.movingSpy.mockClear()
    await ltr.setFrameMT({
      insets: { left: 20, right: 40 },
      width: 500,
      align: 'end',
    })
    assertNoLayoutWrites(ltr.movingSpy)
    expect(ltr.movingStyle.transform).toBe('translate(460px, -1500px)')
    expect(ltr.movingStyle.width).toBe('500px')

    const rtl = await setup(
      { insets: { left: 20, right: 40 }, width: 500, align: 'start' },
      false,
      'bottom',
      800,
      true,
    )
    expect(rtl.movingStyle.transform).toBe('translate(460px, -1500px)')
    expect(rtl.movingStyle.width).toBe('500px')

    rtl.movingSpy.mockClear()
    await rtl.setFrameMT({
      insets: { left: 20, right: 40 },
      width: 500,
      align: 'end',
    })
    assertNoLayoutWrites(rtl.movingSpy)
    expect(rtl.movingStyle.transform).toBe('translate(20px, -1500px)')
    expect(rtl.movingStyle.width).toBe('500px')
  })

  it('keeps maxWidth and percentage width responsive on resize and updates getViewportSizeMT', async () => {
    const {
      render,
      setFrameMT,
      movingStyle,
      movingSpy,
      getViewportSizeMT,
    } = await setup({
      insets: { left: 16, right: 16, bottom: 8 },
      maxWidth: 664,
    })
    expect(await getViewportSizeMT()).toEqual({ width: 1000, height: 1000 })
    expect(movingStyle.transform).toBe('translate(168px, -1508px)')
    expect(movingStyle.width).toBe('664px')

    // Window widens to 1200x900: centered 664px card re-centers via transform with zero width/left layout writes.
    movingSpy.mockClear()
    const resized = await render(undefined, undefined, undefined, 1200, 900)
    for (const [style] of movingSpy.mock.calls) {
      expect(style).not.toHaveProperty('left')
      expect(style).not.toHaveProperty('width')
    }
    expect(await resized.getViewportSizeMT()).toEqual({
      width: 1200,
      height: 900,
    })
    expect(movingStyle.transform).toBe('translate(268px, -1358px)')
    expect(movingStyle.width).toBe('664px')

    // Calling setFrame on the live controller with percentage preserves responsiveness across resizes.
    await setFrameMT({ width: '60%' })
    expect(movingStyle.transform).toBe('translate(240px, -1350px)')
    expect(movingStyle.width).toBe('720px')

    await render(undefined, undefined, undefined, 800, 700)
    expect(await resized.getViewportSizeMT()).toEqual({
      width: 800,
      height: 700,
    })
    expect(movingStyle.transform).toBe('translate(160px, -1050px)')
    expect(movingStyle.width).toBe('480px')
  })

  it.each(['parent-first', 'outer-first'] as const)(
    'clamps SheetBody to full 100% width in the same tick when full-frame setFrame clears maxWidth (%s)',
    async order => {
      const {
        setFrameMT,
        bodyContext,
        measureSurfaceMT,
        measureBodyParentMT,
        movingStyle,
        getElementSpy,
      } = await setup(
        { insets: { left: 16, right: 16, bottom: 8 }, maxWidth: 664 },
        false,
        'bottom',
        1000,
        false,
      )
      const writeBody = getElementSpy('body')
      await bodyContext.attachBodyClipMT('clip')
      await bodyContext.attachBodyMT('body', { top: 40, left: 60, right: 84 })
      await measureSurfaceMT({ left: 168, top: 0 })
      await measureBodyParentMT({ left: 0, top: 0, width: 664, height: 992 })
      await bodyContext.measureBodyMT({
        left: 10,
        top: 24,
        width: 644,
        height: 968,
      })
      writeBody.mockClear()

      // Full-frame replacement resets left, right, maxWidth, width, align back to 100% full width.
      await setFrameMT({ insets: { bottom: 0 } })
      expect(movingStyle.width).toBe('100%')
      expect(movingStyle.transform).toBe('translate(0px, -1500px)')
      // Same-tick clamping accounts for horizontalPadding (20px) + 10px body offset -> left=50px, right=74px!
      expect(writeBody).toHaveBeenCalledWith(
        expect.objectContaining({ left: '50px', right: '74px' }),
      )

      // Subsequent native layoutchange events in either order must not cause a second write.
      writeBody.mockClear()
      await measureSurfaceMT({ left: 0, top: 0 })
      if (order === 'parent-first') {
        await measureBodyParentMT({
          left: 0,
          top: 0,
          width: 1000,
          height: 1000,
        })
        await bodyContext.measureBodyMT({
          left: 10,
          top: 24,
          width: 980,
          height: 976,
        })
      } else {
        await bodyContext.measureBodyMT({
          left: 10,
          top: 24,
          width: 980,
          height: 976,
        })
        await measureBodyParentMT({
          left: 0,
          top: 0,
          width: 1000,
          height: 1000,
        })
      }
      assertNoLayoutWrites(writeBody)
    },
  )

  it('clamps negative sizes to 0px and ignores invalid width and maxWidth values', async () => {
    const { setFrameMT, movingStyle } = await setup({
      insets: { bottom: 8 },
      width: -10 as number,
    })
    expect(movingStyle.width).toBe('0px')

    await setFrameMT({
      width: '50px%' as unknown as `${number}%`,
      maxWidth: '%' as unknown as `${number}%`,
    })
    expect(movingStyle.width).toBe('100%')

    await setFrameMT({
      width: Number.NaN,
      maxWidth: '   %' as unknown as `${number}%`,
    })
    expect(movingStyle.width).toBe('100%')

    const unapplied = await setup({
      insets: { bottom: 8 },
      width: Number.NaN,
    })
    expect(unapplied.movingStyle.width).toBeUndefined()
  })

  it('auto-settles deferred viewport bounds after idle animation frames when { animating: false } is omitted', async () => {
    const { setFrameMT, movingStyle, movingSpy, viewportStyle } = await setup(
      { insets: { bottom: 0 } },
      false,
      'bottom',
      1000,
      false,
    )

    // Continuous animated frames move mover transform immediately and keep viewport layout deferred.
    await setFrameMT({ insets: { bottom: 2 } }, { animating: true })
    vi.advanceTimersByTime(16)
    expect(movingStyle.transform).toBe('translate(0px, -1502px)')
    expect(viewportStyle.height).toBe('1000px')

    await setFrameMT({ insets: { bottom: 5 } }, { animating: true })
    vi.advanceTimersByTime(16)
    expect(movingStyle.transform).toBe('translate(0px, -1505px)')
    expect(viewportStyle.height).toBe('1000px')

    await setFrameMT({ insets: { bottom: 8 } }, { animating: true })
    expect(movingStyle.transform).toBe('translate(0px, -1508px)')
    expect(viewportStyle.height).toBe('1000px')

    // After idle rAF ticks with no further animating calls, viewport layout settles automatically.
    vi.advanceTimersByTime(64)
    expect(movingStyle.transform).toBe('translate(0px, -1508px)')
    expect(viewportStyle.height).toBe('992px')
    assertNoLayoutWrites(movingSpy)
  })

  it.each(['right', 'left'] as const)(
    'supports SheetBody horizontal fit safe-area reserve and zero-write drag clipping for side="%s"',
    async side => {
      const {
        setPositionMT,
        setSheetSizeMT,
        bodyContext,
        measureBodyParentMT,
        getElementStyle,
        getElementSpy,
      } = await setup(null, true, side, 0)
      const slotStyle = getElementStyle('slot')
      const clipStyle = getElementStyle('clip')
      const writeBody = getElementSpy('body')
      const writeClip = getElementSpy('clip')
      await bodyContext.attachBodySlotMT('slot')
      await bodyContext.attachBodyClipMT('clip')
      await bodyContext.attachBodyMT(
        'body',
        side === 'right' ? { top: 20, right: 64 } : { top: 20, left: 64 },
      )

      // 24px sibling on the open side overlaps part of the edge; reserves remaining 40px.
      await measureBodyParentMT({ left: 0, top: 0, width: 24, height: 1000 })
      await bodyContext.measureBodyMT({
        left: side === 'left' ? 24 : 0,
        top: 0,
        width: 0,
        height: 1000,
      })
      await bodyContext.measureIntrinsicBodyMT({ width: 220, height: 980 })
      expect(slotStyle.width).toBe('260px')
      // Simulate useSnap updating the resolved fit drawer size before subsequent layout writes.
      await setSheetSizeMT(284)

      await bodyContext.measureBodyMT({
        left: side === 'left' ? 24 : 0,
        top: 0,
        width: 260,
        height: 1000,
      })
      await measureBodyParentMT({ left: 0, top: 0, width: 284, height: 1000 })
      expect(clipStyle.width).toBe('220px')

      writeBody.mockClear()
      writeClip.mockClear()
      await setPositionMT(160)
      await setPositionMT(284)
      assertNoLayoutWrites(writeClip)
      assertNoLayoutWrites(writeBody)
      expect(writeBody).toHaveBeenLastCalledWith({
        transform: 'translateX(0px)',
      })
    },
  )

  it('applies fit snap bounds min and max to SheetBody intrinsic wrapper minus bottom safe-area reserve', async () => {
    const minSetup = await setup(
      { insets: { bottom: 8 } },
      true,
      'bottom',
      0,
      false,
      24,
      200,
      500,
    )
    const minSlot = minSetup.getElementStyle('slot')
    const minClip = minSetup.getElementStyle('clip')
    const minWrapper = minSetup.getElementStyle('intrinsic')
    await minSetup.bodyContext.attachBodySlotMT('slot')
    await minSetup.bodyContext.attachBodyIntrinsicMT('intrinsic')
    await minSetup.bodyContext.attachBodyClipMT('clip')
    await minSetup.bodyContext.attachBodyMT('body', { bottom: 34 })
    // Top handle 24px + bottom gap 8px -> bottomReserve = 26px, overhead = 50px.
    // Content natural height 0px < min (200 - 50 = 150px) -> wrapper gets minHeight=150px, slot=176px (total 200px!).
    await minSetup.measureBodyParentMT({
      left: 0,
      top: 0,
      width: 320,
      height: 24,
    })
    await minSetup.bodyContext.measureBodyMT({
      left: 0,
      top: 24,
      width: 320,
      height: 0,
    })
    await minSetup.bodyContext.measureIntrinsicBodyMT({ width: 320, height: 0 })
    expect(minWrapper).toEqual({ 'min-height': '150px', 'max-height': '450px' })
    expect(minSlot.height).toBe('176px')
    // Pass #1 already sets the final clip height (150px), never clipping to 0px.
    expect(minClip.height).toBe('150px')

    // Tall content (900px > max 450px) clamps slot cleanly to 450 + 26 = 476px (+24px handle = 500px).
    await minSetup.bodyContext.measureIntrinsicBodyMT({
      width: 320,
      height: 900,
    })
    expect(minSlot.height).toBe('476px')
    expect(minClip.height).toBe('450px')
  })

  it('parses px strings in width and maxWidth while rejecting invalid strings', async () => {
    const { setFrameMT, movingStyle } = await setup({
      insets: { left: 16, right: 16, bottom: 8 },
      maxWidth: '664px',
    })
    expect(movingStyle.transform).toBe('translate(168px, -1508px)')
    expect(movingStyle.width).toBe('664px')

    await setFrameMT({ width: '500px' })
    expect(movingStyle.transform).toBe('translate(250px, -1500px)')
    expect(movingStyle.width).toBe('500px')

    await setFrameMT({
      width: 'px' as unknown as `${number}px`,
      maxWidth: '50%px' as unknown as `${number}px`,
    })
    expect(movingStyle.width).toBe('100%')
  })

  it('updates surface geometry, bottom clip, corners, and SheetBody clamping reactively for controlled frame and cornerRadius', async () => {
    const {
      render,
      bodyContext,
      measureSurfaceMT,
      measureBodyParentMT,
      surfaceStyle,
      movingStyle,
      viewportStyle,
      getElementSpy,
    } = await setup(undefined, false, 'bottom', 800, false)

    const writeBody = getElementSpy('body')
    await bodyContext.attachBodyClipMT('clip')
    await bodyContext.attachBodyMT('body', { right: 84 })
    await render(
      undefined,
      undefined,
      undefined,
      1000,
      1000,
      {
        frame: { insets: { left: 16, right: 16, bottom: 8 }, maxWidth: 664 },
        cornerRadius: 26,
      },
    )
    expect(movingStyle.transform).toBe('translate(168px, -1508px)')
    expect(movingStyle.width).toBe('664px')
    expect(movingStyle.overflow).toBe('hidden')
    expect(movingStyle['border-bottom-right-radius']).toBe('26px')
    expect(surfaceStyle['border-top-left-radius']).toBe('26px')
    expect(surfaceStyle.transform).toBe('translateY(1100px)')

    await measureSurfaceMT({ left: 0, top: 0 })
    await measureBodyParentMT({ left: 0, top: 0, width: 664, height: 992 })
    await bodyContext.measureBodyMT({
      left: 0,
      top: 0,
      width: 664,
      height: 992,
    })
    writeBody.mockClear()

    // Controlled prop update widens to full screen immediately and clamps SheetBody in the same tick.
    await render(
      undefined,
      undefined,
      undefined,
      1000,
      1000,
      {
        frame: { insets: { bottom: 0 } },
        cornerRadius: {
          topLeft: 18,
          topRight: 18,
          bottomLeft: 0,
          bottomRight: 0,
        },
      },
    )
    expect(movingStyle.width).toBe('100%')
    expect(movingStyle.overflow).toBe('hidden')
    expect(movingStyle.transform).toBe('translate(0px, -1500px)')
    expect(surfaceStyle.transform).toBe('translateY(1100px)')
    expect(viewportStyle.height).toBe('800px')
    expect(surfaceStyle['border-top-left-radius']).toBe('18px')
    expect(writeBody).toHaveBeenCalledWith(
      expect.objectContaining({ right: '84px' }),
    )
  })

  it('skips redundant SheetBody clip height writes when vertical insets do not overlap', async () => {
    const { bodyContext, measureBodyParentMT, getElementSpy } = await setup(
      null,
      false,
      'bottom',
      600,
      false,
    )
    const writeClip = getElementSpy('clip')
    const writeBody = getElementSpy('body')
    await bodyContext.attachBodyClipMT('clip')
    await bodyContext.attachBodyMT('body', { top: 64 })
    // Max snap 600 inside 1000 viewport settles at top=400 (> 64), so top/bottom overlap is 0.
    await measureBodyParentMT({ left: 0, top: 0, width: 1000, height: 600 })
    await bodyContext.measureBodyMT({
      left: 0,
      top: 24,
      width: 1000,
      height: 576,
    })
    assertNoLayoutWrites(writeClip)
    assertNoLayoutWrites(writeBody)
    expect(writeClip).toHaveBeenLastCalledWith({
      transform: 'translateY(-200px)',
    })
    expect(writeBody).toHaveBeenLastCalledWith({
      transform: 'translateY(200px)',
    })
  })

  it('skips redundant corner writes on mount and mirrors uniform top corners onto PaintedSurface', async () => {
    const { surfaceStyle, surfaceSpy, setCornerRadiusMT } = await setup(
      { insets: { bottom: 8 } },
      false,
      'bottom',
      800,
      false,
      24,
    )
    // Initial corners are seeded in SheetSurface JSX, so mount writes zero redundant corner styles.
    expect(surfaceStyle['border-top-left-radius']).toBeUndefined()
    expect(surfaceStyle['border-top-right-radius']).toBeUndefined()
    expect(surfaceStyle['border-bottom-left-radius']).toBeUndefined()
    expect(surfaceStyle['border-bottom-right-radius']).toBeUndefined()

    // Updating uniform top corners mirrors them across all 4 corners of PaintedSurface for hardware outline clipping.
    surfaceSpy.mockClear()
    await setCornerRadiusMT({
      topLeft: 12,
      topRight: 12,
      bottomLeft: 24,
      bottomRight: 24,
    })
    expect(surfaceSpy).toHaveBeenCalledTimes(1)
    expect(surfaceSpy).toHaveBeenCalledWith({
      'border-top-left-radius': '12px',
      'border-top-right-radius': '12px',
      'border-bottom-right-radius': '12px',
      'border-bottom-left-radius': '12px',
    })
  })

  it('preserves live fullscreen surface styles on same-node worklet re-bind and restores them when React resets inline style', async () => {
    const {
      attachSheetMT,
      attachSurfaceMT,
      setFrameMT,
      setCornerRadiusMT,
      getElementStyle,
      getElementSpy,
    } = await setup(
      { insets: { left: 16, right: 16, bottom: 8 }, maxWidth: 664 },
      false,
      'bottom',
      800,
      false,
      26,
    )
    const moverStyleState = getElementStyle('moverWrapper', {
      width: '664px',
      transform: 'translate(168px, -408px)',
    })
    const surfaceStyleState = getElementStyle('surfaceWrapper', {
      'border-top-left-radius': '26px',
      'border-top-right-radius': '26px',
    })
    const writeMover = getElementSpy('moverWrapper')
    const writeSurface = getElementSpy('surfaceWrapper')

    await attachSheetMT('moverWrapper', 'width:664px;', {
      nodeId: 'rawMover',
      freshWrapper: true,
    })
    await attachSurfaceMT('surfaceWrapper', 'bg:#111;', {
      nodeId: 'rawSurface',
      freshWrapper: true,
    })
    // Enter fullscreen on MTS: clears mover width to 100%, transform to translate(0px, -1500px), corners to 0px.
    await setFrameMT({ insets: { bottom: 0 } })
    await setCornerRadiusMT(0)
    expect(moverStyleState.width).toBe('100%')
    expect(moverStyleState.transform).toBe('translate(0px, -1500px)')
    expect(surfaceStyleState['border-top-left-radius']).toBe('0px')

    // Case 1: Re-render without React style change (oldFn(null) -> newFn(newWrapper)).
    // Non-spread MoverView emits zero redundant writes, while spread PaintedSurface
    // self-heals live MTS styles in case @lynx-js/react < 0.114.5 updateSpread reset them.
    writeMover.mockClear()
    writeSurface.mockClear()
    await attachSheetMT(null)
    await attachSheetMT('moverWrapper', 'width:664px;', {
      nodeId: 'rawMover',
      freshWrapper: true,
    })
    await attachSurfaceMT(null)
    await attachSurfaceMT('surfaceWrapper', 'bg:#111;', {
      nodeId: 'rawSurface',
      freshWrapper: true,
    })
    expect(writeMover).not.toHaveBeenCalled()
    expect(surfaceStyleState['border-top-left-radius']).toBe('0px')

    // Case 2: Re-render where React style changed (e.g. backgroundColor or frame changed),
    // causing __SetInlineStyles to reset native inline styles back to JSX mount values.
    Object.assign(moverStyleState, {
      width: '664px',
      transform: 'translate(168px, -408px)',
    })
    Object.assign(surfaceStyleState, {
      'border-top-left-radius': '26px',
      'border-top-right-radius': '26px',
    })
    await attachSheetMT(null)
    await attachSheetMT('moverWrapper', 'width:600px;', {
      nodeId: 'rawMover',
      freshWrapper: true,
    })
    await attachSurfaceMT(null)
    await attachSurfaceMT('surfaceWrapper', 'bg:#222;', {
      nodeId: 'rawSurface',
      freshWrapper: true,
    })
    expect(moverStyleState.width).toBe('100%')
    expect(moverStyleState.transform).toBe('translate(0px, -1500px)')
    expect(surfaceStyleState['border-top-left-radius']).toBe('0px')
  })

  it('transitions bottom insets 0 <-> 8 and cornerRadius 0 <-> 24 continuously without a ±paintHeight jump or overflow flip', async () => {
    const {
      movingStyle,
      surfaceStyle,
      movingSpy,
      surfaceSpy,
      setFrameMT,
      setCornerRadiusMT,
    } = await setup({ insets: { bottom: 0 } }, false, 'bottom', 800, false, 0)

    expect(movingStyle.overflow).toBe('hidden')
    expect(movingStyle.transform).toBe('translate(0px, -1500px)')
    expect(surfaceStyle.transform).toBe('translateY(1100px)')

    movingSpy.mockClear()
    surfaceSpy.mockClear()
    for (const bottom of [2, 5, 8, 5, 0]) {
      await setFrameMT({ insets: { bottom } }, { animating: true })
      expect(movingStyle.overflow).toBe('hidden')
      expect(movingStyle.transform).toBe(`translate(0px, -${1500 + bottom}px)`)
      expect(surfaceStyle.transform).toBe('translateY(1100px)')
    }
    assertNoLayoutWrites(movingSpy)
    assertNoLayoutWrites(surfaceSpy)
    // Changing only insets.bottom keeps PaintedSurface transform untouched.
    expect(surfaceSpy).not.toHaveBeenCalled()

    await setCornerRadiusMT(24)
    expect(movingStyle.overflow).toBe('hidden')
    expect(movingStyle.transform).toBe('translate(0px, -1500px)')
    expect(movingStyle['border-bottom-left-radius']).toBe('24px')
    expect(surfaceStyle.transform).toBe('translateY(1100px)')

    await setCornerRadiusMT(0)
    expect(movingStyle.overflow).toBe('hidden')
    expect(movingStyle.transform).toBe('translate(0px, -1500px)')
    expect(movingStyle['border-bottom-left-radius']).toBe('0px')
    expect(surfaceStyle.transform).toBe('translateY(1100px)')
  })

  it('clears SheetBody horizontal safe-area insets back to 0px across worklet ref re-binds and restores seeded clip height', async () => {
    const {
      bodyContext,
      measureBodyParentMT,
      getElementStyle,
    } = await setup(null, false, 'bottom', 800, false)
    const bodyStyle = getElementStyle('bodyCustom', {
      left: '0px',
      right: '0px',
    })
    const clipStyleState = getElementStyle('clipCustom', { height: '707px' })

    await bodyContext.attachBodyClipMT('clipCustom', 707, 'false|707px', {
      nodeId: 'rawClip',
      freshWrapper: true,
    })
    await bodyContext.attachBodyMT(
      'bodyCustom',
      {
        top: 59,
        bottom: 34,
        left: 44,
        right: 44,
      },
      {
        nodeId: 'rawBody',
        freshWrapper: true,
      },
    )
    await measureBodyParentMT({ left: 0, top: 0, width: 1000, height: 800 })
    await bodyContext.measureBodyMT({
      left: 0,
      top: 0,
      width: 1000,
      height: 800,
    })
    expect(bodyStyle.left).toBe('44px')
    expect(bodyStyle.right).toBe('44px')
    // Seeded clip height (800 - 34 = 766; top=59 does not overlap settledTop=200)
    // updates cleanly when actual settled overlap differs, and survives re-bind!
    expect(clipStyleState.height).toBe('766px')

    // Simulate ReactLynx re-render toggling left/right insets from 44 -> 0:
    // oldFn(null) followed by newFn(makeBody(), { left: 0, right: 0 }).
    await bodyContext.attachBodyClipMT(null)
    await bodyContext.attachBodyMT(null, undefined)
    await bodyContext.attachBodyClipMT('clipCustom', 707, 'false|707px', {
      nodeId: 'rawClip',
      freshWrapper: true,
    })
    await bodyContext.attachBodyMT(
      'bodyCustom',
      {
        top: 59,
        bottom: 34,
        left: 0,
        right: 0,
      },
      {
        nodeId: 'rawBody',
        freshWrapper: true,
      },
    )
    expect(bodyStyle.left).toBe('0px')
    expect(bodyStyle.right).toBe('0px')
  })

  it('keeps surface translate constant while rising to initialSnap and keeps bottom anchored on overshoot or drag', async () => {
    const {
      setPositionMT,
      setPresenceMT,
      surfaceStyle,
      movingStyle,
      surfaceSpy,
      dragSurfaceMT,
    } = await setup(
      { insets: { bottom: 8 }, width: '50%' },
      false,
      'bottom',
      800,
      false,
      24,
    )
    await setPresenceMT(PresenceState.Entering)
    await setPositionMT(120)
    expect(surfaceStyle.transform).toBe('translateY(1100px)')
    expect(movingStyle.overflow).toBe('hidden')
    expect(movingStyle['border-bottom-right-radius']).toBe('24px')

    // Zero PaintedSurface style writes across the entire 0 -> 400 entry travel.
    surfaceSpy.mockClear()
    for (const sample of [200, 280, 360, 400]) {
      await setPositionMT(sample)
    }
    expect(surfaceSpy).not.toHaveBeenCalled()
    expect(surfaceStyle.transform).toBe('translateY(1100px)')

    // Overshoot past initialSnap (412 > 400) keeps panel bottom anchored at 1000 - 8 = 992px.
    await setPositionMT(412)
    expect(movingStyle.transform).toBe('translate(250px, -1508px)')
    expect(surfaceStyle.transform).toBe('translateY(1088px)')

    // Dragging while presence is still Entering (both up to 620 and down to 240)
    // ends the entry slide and keeps the panel bottom locked at 992px (bottom: 8px).
    await dragSurfaceMT()
    await setPositionMT(620)
    expect(movingStyle.transform).toBe('translate(250px, -1508px)')
    expect(surfaceStyle.transform).toBe('translateY(880px)')
    await setPositionMT(240)
    expect(movingStyle.transform).toBe('translate(250px, -1508px)')
    expect(surfaceStyle.transform).toBe('translateY(1260px)')
  })

  it('slides an intact expanded card when opening directly to a non-initial snap and cleans up fit bounds when switching away from fit', async () => {
    const {
      setPositionMT,
      setPresenceMT,
      surfaceStyle,
      surfaceSpy,
      openSurfaceMT,
    } = await setup(
      { insets: { bottom: 12 }, width: '50%' },
      false,
      'bottom',
      800,
      false,
      24,
    )
    await setPresenceMT(PresenceState.Left)
    await openSurfaceMT(800)
    await setPresenceMT(PresenceState.Entering)
    await setPositionMT(100)
    // Entry floor uses the 800px non-initial target (1500 - 800 = 700px surface translateY), not 400px or 100px.
    expect(surfaceStyle.transform).toBe('translateY(700px)')
    surfaceSpy.mockClear()
    for (const sample of [250, 500, 800]) {
      await setPositionMT(sample)
    }
    expect(surfaceSpy).not.toHaveBeenCalled()

    // Verify dynamic fit -> fixed snap switch clears minHeight/maxHeight on SheetBody wrapper,
    // and multiple SheetBody subscribers clean up hub.subscribers on unmount.
    cleanup()
    const wrapperStyle: Record<string, string | null> = {}
    function onDynamicStyleWrite(target: string, patch: StylePatch) {
      if (target === 'body') {
        Object.assign(wrapperStyle, patch)
      }
    }

    const { result, rerender } = renderHook(
      (hookProps: DynamicFitHarnessProps) => useDynamicFitHarness(hookProps),
      { initialProps: { fitMode: true, onStyleWrite: onDynamicStyleWrite } },
    )

    const initialCount = await runOnMainThread(
      result.current.attachAndMeasureFirstPassMT,
    )()
    expect(initialCount).toBe(2)
    expect(wrapperStyle['min-height']).toBe('166px')
    expect(wrapperStyle['max-height']).toBe('466px')

    await act(async () => {
      rerender({ fitMode: false, onStyleWrite: onDynamicStyleWrite })
      await Promise.resolve()
    })
    expect(wrapperStyle['min-height']).toBeNull()
    expect(wrapperStyle['max-height']).toBeNull()

    // Unmounting both SheetBody instances removes all subscribers cleanly.
    const remainingCount = await runOnMainThread(
      result.current.detachAllBodiesMT,
    )()
    expect(remainingCount).toBe(0)
  })

  it('uses cross-axis padding on fit SheetBody without intrinsic reservation when only cross-axis insets are set, and cleans up across mode switches', async () => {
    const {
      render,
      bodyContext,
      measureSurfaceMT,
      measureBodyParentMT,
      setFrameMT,
      getElementStyle,
    } = await setup({ insets: { bottom: 8 } }, true, 'bottom', 0, false)
    const slotStyle = getElementStyle('slot')
    const bodyStyle = getElementStyle('body')

    await bodyContext.attachBodySlotMT('slot')
    await bodyContext.attachBodyClipMT('clip')
    await bodyContext.attachBodyMT('body', { left: 24, right: 44 })
    await measureBodyParentMT({ left: 0, top: 0, width: 1000, height: 220 })
    await bodyContext.measureBodyMT({
      left: 0,
      top: 0,
      width: 1000,
      height: 220,
    })

    expect(await bodyContext.hasFitBodyMT()).toBe(false)
    expect(slotStyle.height).toBeUndefined()
    expect(bodyStyle['padding-left']).toBe('24px')
    expect(bodyStyle['padding-right']).toBe('44px')
    expect(bodyStyle.left).toBeUndefined()

    // Shifting horizontal surface bounds shrinks cross-axis padding without intrinsic reservation.
    await setFrameMT({
      insets: { left: 16, right: 16, bottom: 8 },
      maxWidth: 664,
    })
    await measureSurfaceMT({ left: 168, top: 0 })
    await measureBodyParentMT({ left: 0, top: 0, width: 664, height: 240 })
    await bodyContext.measureBodyMT({
      left: 0,
      top: 0,
      width: 664,
      height: 240,
    })
    expect(bodyStyle['padding-left']).toBe('0px')
    expect(bodyStyle['padding-right']).toBe('0px')

    // Adding a main-axis inset switches cleanly to intrinsic absolute positioning and clears padding-*.
    await bodyContext.attachBodyMT('body', { top: 48, left: 24, right: 44 })
    await setFrameMT({ insets: { bottom: 8 } })
    await render(undefined, undefined, undefined, 1000, 1000)
    expect(await bodyContext.hasFitBodyMT()).toBe(true)
    expect(bodyStyle['padding-left']).toBeNull()
    expect(bodyStyle['padding-right']).toBeNull()
    expect(bodyStyle.left).toBe('24px')
    expect(bodyStyle.right).toBe('44px')

    // Switching back to cross-axis-only clears main-axis overrides and restores padding-*.
    await bodyContext.attachBodyMT('body', { left: 24, right: 44 })
    expect(await bodyContext.hasFitBodyMT()).toBe(false)
    expect(bodyStyle.left).toBeNull()
    expect(bodyStyle.right).toBeNull()
    expect(bodyStyle['padding-left']).toBe('24px')
    expect(bodyStyle['padding-right']).toBe('44px')
  })
})
