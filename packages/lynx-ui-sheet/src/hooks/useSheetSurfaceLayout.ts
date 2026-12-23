// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  runOnMainThread,
  useEffect,
  useMainThreadRef,
  useMemo,
  useRef,
} from '@lynx-js/react'
import type { MainThreadRef } from '@lynx-js/react'

import type { PresenceState } from '@lynx-js/lynx-ui-presence'
import { createMotionValue } from '@lynx-js/motion/mini'
import type { MotionValue } from '@lynx-js/motion/mini'
import type { MainThread } from '@lynx-js/types'

import { getInternalSheetSurface } from '../context'
import type {
  InternalSheetSurfaceAppliedStyles,
  InternalSheetSurfaceHostMT,
  SheetBodyContextValue,
  SheetLayoutRect,
  SheetSurfaceBodyHubMT,
  SheetSurfaceRenderSeed,
} from '../context'
import type {
  SheetContentProps,
  SheetSurfaceHandle,
  SheetViewportSize,
} from '../types'
import { getSheetTransform, syncMainThreadStyleKeyMT } from '../utils'
import type { MainThreadStyleSyncState, SheetResolvedSide } from '../utils'

interface SheetSurfaceLayoutOptions {
  position: MainThreadRef<MotionValue<number>>
  presence: MainThreadRef<PresenceState>
  resolvedSide: SheetResolvedSide
  enableRTL: boolean
  surface?: SheetSurfaceHandle
  surfaceStyle?: SheetContentProps['style']
  screenHeight: number
  screenWidth: number
  ownsSettleTransformMT?: () => boolean
  allowOverDrag: boolean
  sheetSizeMTRef: MainThreadRef<number>
  movingSurfaceMTRef?: MainThreadRef<MainThread.Element | null>
  maxSnapSize: number
  hasFitSnapPoint: boolean
  fitMinSize?: number
  fitMaxSize?: number
  onFitBodyLayoutMT?: (height: number) => void
  footerHeightMTRef?: MainThreadRef<number>
  updateFooterPositionMT?: (visibleHeight: number) => void
  initialSize: (index: number) => number
  initialSnap: number
  surfaceLifecycleMTRef?: MainThreadRef<
    {
      open: (entryTargetSize?: number) => void
      setEntryTarget: (entryTargetSize: number) => void
      drag: () => void
      settle: () => void
    } | null
  >
  onSurfaceReadyMT?: () => void
  onMotionValueChangeMT?: (value: number) => void
}

/**
 * Own core Sheet surface movement, paint coverage, and lightweight subscriber
 * slots for optional `useSheetSurface` and `SheetBody` plugins.
 */
export function useSheetSurfaceLayout({
  position,
  presence,
  resolvedSide,
  enableRTL,
  surface,
  surfaceStyle,
  screenHeight,
  screenWidth,
  allowOverDrag,
  ownsSettleTransformMT,
  sheetSizeMTRef,
  movingSurfaceMTRef,
  maxSnapSize,
  hasFitSnapPoint,
  fitMinSize,
  fitMaxSize,
  onFitBodyLayoutMT,
  footerHeightMTRef,
  updateFooterPositionMT,
  initialSize,
  initialSnap,
  surfaceLifecycleMTRef,
  onSurfaceReadyMT,
  onMotionValueChangeMT,
}: SheetSurfaceLayoutOptions) {
  const isBottom = resolvedSide === 'bottom'
  const horizontal = resolvedSide === 'left' || resolvedSide === 'right'
  const internalSurface = getInternalSheetSurface(surface)
  const hostStyleInfo = internalSurface?.resolveHostConfig(surfaceStyle)
  const hostStyleConfig = hostStyleInfo?.styleConfig
  const initialBottomInset = isBottom
    ? (internalSurface?.getBaseBottomInset() ?? 0)
    : 0
  const mountSeedRef = useRef<SheetSurfaceRenderSeed | null | undefined>(
    undefined,
  )
  if (mountSeedRef.current === undefined) {
    mountSeedRef.current = internalSurface
      ? internalSurface.resolveRenderSeed(resolvedSide, screenWidth, enableRTL)
      : null
  }
  const initialSeed = mountSeedRef.current ?? undefined
  const seededSurface = initialSeed?.seededSurface
  const initialViewportHeight = isBottom
    ? Math.min(maxSnapSize, Math.max(0, screenHeight - initialBottomInset))
    : maxSnapSize
  const pluginMTRef = internalSurface?.pluginMTRef
  const attachHostMT = internalSurface?.attachHostMT

  const surfaceMTRef = useMainThreadRef<MainThread.Element | null>(null)
  const viewportMTRef = useMainThreadRef<MainThread.Element | null>(null)
  const movingSyncMTRef = useMainThreadRef<MainThreadStyleSyncState>({
    nodeKey: null,
    styleKey: undefined,
  })
  const surfaceSyncMTRef = useMainThreadRef<MainThreadStyleSyncState>({
    nodeKey: null,
    styleKey: undefined,
  })
  const viewportSyncMTRef = useMainThreadRef<MainThreadStyleSyncState>({
    nodeKey: null,
    styleKey: undefined,
  })
  const unsubscribePositionMTRef = useMainThreadRef<(() => void) | null>(null)
  const viewportSizeMTRef = useMainThreadRef<SheetViewportSize>({
    width: screenWidth,
    height: screenHeight,
  })
  const surfaceStylesMTRef = useMainThreadRef<
    InternalSheetSurfaceAppliedStyles
  >({
    moverLeftPx: initialSeed?.horizontalBounds?.left ?? 0,
    moverTranslateY: 0,
    moverWidth: initialSeed?.horizontalBounds
      ? `${initialSeed.horizontalBounds.width}px`
      : '',
    moverHeight: screenHeight ? `${screenHeight * 1.5}px` : '',
    moverOverflow: 'visible',
    moverCornerKey: '',
    surfaceHeight: screenHeight ? `${screenHeight * 1.5}px` : '',
    surfaceTranslateY: 0,
    translation: initialSeed?.horizontalBounds
      ? `translate(${initialSeed.horizontalBounds.left}px, 0px)`
      : '',
    viewportHeight: `${initialViewportHeight}px`,
  })
  const bodyHubMTRef = useMainThreadRef<SheetSurfaceBodyHubMT>({
    nextId: 0,
    subscribers: [],
    hasRange: false,
    rangeStart: 0,
    rangeSize: 0,
    surfaceLeft: initialSeed?.horizontalBounds?.left ?? 0,
    surfaceTop: 0,
    horizontalOverride: initialSeed?.horizontalBounds ?? null,
    parentRect: {},
    settledBottom: initialBottomInset,
    footerHeightMTRef,
  })
  const hostMTRef = useMainThreadRef<InternalSheetSurfaceHostMT | null>(null)
  const surfaceOpsMTRef = useMainThreadRef<
    {
      updateSurface: () => void
      settle: () => boolean
      bindPosition: (allowLazyInit?: boolean) => void
    } | null
  >(null)

  function getViewportSizeMT(): SheetViewportSize {
    'main thread'
    const size = viewportSizeMTRef.current
    return { width: size.width, height: size.height }
  }

  function hasFitBodyMT() {
    'main thread'
    if (!hasFitSnapPoint) return false
    const subs = bodyHubMTRef.current.subscribers
    for (const sub of subs) {
      if (sub.isFitBody()) return true
    }
    return false
  }

  function notifyBodyRangeMT(start: number, size: number) {
    'main thread'
    const hub = bodyHubMTRef.current
    hub.hasRange = true
    hub.rangeStart = start
    hub.rangeSize = size
    const subs = hub.subscribers
    for (const sub of subs) {
      sub.onUpdate()
    }
  }

  function requestUpdateSurfaceMT() {
    'main thread'
    surfaceOpsMTRef.current?.updateSurface()
  }

  function syncHostRefMT() {
    'main thread'
    viewportSizeMTRef.current = { width: screenWidth, height: screenHeight }
    const hub = bodyHubMTRef.current
    hub.footerHeightMTRef = footerHeightMTRef
    hub.onFitBodyLayout = onFitBodyLayoutMT
    hub.requestSurfaceUpdate = requestUpdateSurfaceMT
    hostMTRef.current = {
      resolvedSide,
      enableRTL,
      hasFitSnapPoint,
      maxSnapSize,
      initialSnap,
      initialSize,
      position,
      presence,
      sheetSizeMTRef,
      viewportSizeMTRef,
      surfaceMTRef,
      movingSurfaceMTRef,
      viewportMTRef,
      appliedStylesMTRef: surfaceStylesMTRef,
      footerHeightMTRef,
      updateFooterPositionMT,
      bodyHubMTRef,
      styleConfig: hostStyleConfig,
      seededSurface,
      notifyBodyRangeMT,
      hasFitBodyMT,
      requestUpdateSurface: requestUpdateSurfaceMT,
    }
  }

  function updateSurfaceMT() {
    'main thread'
    const motion = position.current
    if (!motion) return
    const value = Math.max(0, motion.get())
    const currentScreenWidth = viewportSizeMTRef.current.width
    const currentScreenHeight = viewportSizeMTRef.current.height
    if (horizontal) {
      const opened = Math.max(sheetSizeMTRef.current, maxSnapSize)
      const rawValue = motion.get()
      const transformValue = allowOverDrag
        ? rawValue
        : Math.min(rawValue, opened)
      const translation = getSheetTransform(resolvedSide, transformValue)
      const applied = surfaceStylesMTRef.current
      const movingSurface = movingSurfaceMTRef?.current
      if (movingSurface && applied.translation !== translation) {
        applied.translation = translation
        movingSurface.setStyleProperties({ transform: translation })
      }
      const extent = allowOverDrag ? value : Math.min(value, opened)
      const panelSize = hasFitSnapPoint && hasFitBodyMT()
        ? Math.max(sheetSizeMTRef.current, maxSnapSize)
        : maxSnapSize
      notifyBodyRangeMT(
        resolvedSide === 'right'
          ? currentScreenWidth - extent
          : extent - panelSize,
        panelSize,
      )
      return
    }

    const paintHeight = Math.max(
      currentScreenHeight * 1.5,
      maxSnapSize,
      sheetSizeMTRef.current,
    )
    const plugin = pluginMTRef?.current
    if (plugin) {
      plugin.updateVerticalSurface(value, paintHeight)
      return
    }

    // Default attached vertical path (zero frame/corner/clip-mask engine overhead).
    if (isBottom) updateFooterPositionMT?.(value)
    const applied = surfaceStylesMTRef.current
    const translateY = resolvedSide === 'top' ? motion.get() : -motion.get()
    applied.moverTranslateY = translateY
    const translation = `translate(${applied.moverLeftPx}px, ${translateY}px)`
    const moverHeight = `${paintHeight}px`
    const movingSurface = movingSurfaceMTRef?.current
    if (
      movingSurface
      && (applied.translation !== translation
        || applied.moverHeight !== moverHeight)
    ) {
      const moverPatch: Record<string, string> = {}
      if (applied.translation !== translation) {
        applied.translation = translation
        // Writing an intermediate transform cancels the native UIView animator.
        if (!ownsSettleTransformMT?.()) moverPatch.transform = translation
      }
      if (applied.moverHeight !== moverHeight) {
        applied.moverHeight = moverHeight
        moverPatch.height = moverHeight
      }
      if (moverPatch.transform || moverPatch.height) {
        movingSurface.setStyleProperties(moverPatch)
      }
    }

    const surfaceEl = surfaceMTRef.current
    const surfaceHeight = `${paintHeight}px`
    if (
      surfaceEl
      && (applied.surfaceHeight !== surfaceHeight
        || applied.surfaceTranslateY !== 0)
    ) {
      const surfacePatch: Record<string, string> = {}
      if (applied.surfaceHeight !== surfaceHeight) {
        applied.surfaceHeight = surfaceHeight
        surfacePatch.height = surfaceHeight
      }
      if (applied.surfaceTranslateY !== 0) {
        applied.surfaceTranslateY = 0
        surfacePatch.transform = 'translateY(0px)'
      }
      surfaceEl.setStyleProperties(surfacePatch)
    }

    if (!hasFitSnapPoint) {
      const viewport = viewportMTRef.current
      const viewportHeight = `${maxSnapSize}px`
      if (viewport && applied.viewportHeight !== viewportHeight) {
        applied.viewportHeight = viewportHeight
        viewport.setStyleProperties({ height: viewportHeight })
      }
      notifyBodyRangeMT(
        isBottom ? currentScreenHeight - value : value - maxSnapSize,
        isBottom ? value : maxSnapSize,
      )
    } else if (hasFitBodyMT()) {
      if (isBottom) {
        notifyBodyRangeMT(
          currentScreenHeight - value,
          Math.max(
            0,
            value - Math.max(0, footerHeightMTRef?.current ?? 0),
          ),
        )
      } else {
        const contentHeight = Math.max(sheetSizeMTRef.current, 0)
        notifyBodyRangeMT(value - contentHeight, contentHeight)
      }
    }
  }

  function settleSurfaceMT() {
    'main thread'
    return pluginMTRef?.current?.onSettle() ?? false
  }

  function handleMotionChangeMT(value: number) {
    'main thread'
    onMotionValueChangeMT?.(value)
    updateSurfaceMT()
  }

  function bindPositionListenerMT(allowLazyInit = false) {
    'main thread'
    unsubscribePositionMTRef.current?.()
    unsubscribePositionMTRef.current = null
    if (!position.current && allowLazyInit) {
      position.current = createMotionValue(0)
    }
    if (position.current) {
      unsubscribePositionMTRef.current = position.current.on(
        'change',
        handleMotionChangeMT,
      )
    }
  }

  function maybeUnbindPositionListenerMT() {
    'main thread'
    if (
      surfaceMTRef.current === null
      && !movingSurfaceMTRef?.current
    ) {
      unsubscribePositionMTRef.current?.()
      unsubscribePositionMTRef.current = null
    }
  }

  function openSurfaceMT(entryTargetSize?: number) {
    'main thread'
    const ops = surfaceOpsMTRef.current
    ops?.bindPosition(true)
    pluginMTRef?.current?.onOpen(entryTargetSize)
    ops?.updateSurface()
  }

  function setEntryTargetSurfaceMT(entryTargetSize: number) {
    'main thread'
    pluginMTRef?.current?.onEntryTarget(entryTargetSize)
    surfaceOpsMTRef.current?.updateSurface()
  }

  function dragSurfaceMT() {
    'main thread'
    pluginMTRef?.current?.onDrag()
    surfaceOpsMTRef.current?.updateSurface()
  }

  function registerSurfaceLifecycleMT() {
    'main thread'
    if (surfaceLifecycleMTRef) {
      surfaceLifecycleMTRef.current = {
        open: openSurfaceMT,
        setEntryTarget: setEntryTargetSurfaceMT,
        drag: dragSurfaceMT,
        settle: settleSurfaceMT,
      }
    }
  }

  function syncHostMT() {
    'main thread'
    surfaceOpsMTRef.current = {
      updateSurface: updateSurfaceMT,
      settle: settleSurfaceMT,
      bindPosition: bindPositionListenerMT,
    }
    viewportSizeMTRef.current = { width: screenWidth, height: screenHeight }
    syncHostRefMT()
    bindPositionListenerMT()
    pluginMTRef?.current?.onHostPropsSync()
    updateSurfaceMT()
  }

  const hostSyncKey = `${screenHeight}|${screenWidth}|${maxSnapSize}|${
    String(hasFitSnapPoint)
  }|${fitMinSize ?? ''}|${fitMaxSize ?? ''}|${resolvedSide}|${
    String(enableRTL)
  }|${hostStyleInfo?.styleSyncKey ?? ''}`
  const lastHostSyncKeyRef = useRef(hostSyncKey)

  useEffect(() => {
    if (lastHostSyncKeyRef.current === hostSyncKey) {
      return
    }
    lastHostSyncKeyRef.current = hostSyncKey
    runOnMainThread(registerSurfaceLifecycleMT)()
    runOnMainThread(syncHostMT)()
  }, [hostSyncKey])

  const measureSurfaceMT = useMemo(
    () => (event: MainThread.LayoutChangeEvent) => {
      'main thread'
      const { left, top } = event.detail ?? event.params
      const hub = bodyHubMTRef.current
      const effectiveLeft = horizontal
        ? left
        : (hub.horizontalOverride
          ? hub.horizontalOverride.left + left
          : surfaceStylesMTRef.current.moverLeftPx + left)
      if (hub.surfaceLeft === effectiveLeft && hub.surfaceTop === top) return
      hub.surfaceLeft = effectiveLeft
      hub.surfaceTop = top
      for (const sub of hub.subscribers) {
        sub.onUpdate()
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Keep MainThread worklet identity stable across unchanged renders.
    [hostSyncKey],
  )

  function measureBodyParentMT(rect?: Partial<SheetLayoutRect>) {
    'main thread'
    if (!rect) return
    const hub = bodyHubMTRef.current
    const parent = hub.parentRect
    const nextLeft = rect.left ?? parent.left
    const nextTop = rect.top ?? parent.top
    const nextWidth = rect.width ?? parent.width
    const nextHeight = rect.height ?? parent.height
    if (
      parent.left === nextLeft
      && parent.top === nextTop
      && parent.width === nextWidth
      && parent.height === nextHeight
    ) {
      return
    }
    parent.left = nextLeft
    parent.top = nextTop
    parent.width = nextWidth
    parent.height = nextHeight
    for (const sub of hub.subscribers) {
      sub.onParentLayout()
    }
  }

  function setSurfaceMTRef(
    element: MainThread.Element | null,
    renderedStyleKey?: string,
  ) {
    'main thread'
    surfaceMTRef.current = element
    if (!element) {
      pluginMTRef?.current?.onSurfaceAttach(null, false, false, false)
      maybeUnbindPositionListenerMT()
      return
    }
    surfaceOpsMTRef.current = {
      updateSurface: updateSurfaceMT,
      settle: settleSurfaceMT,
      bindPosition: bindPositionListenerMT,
    }
    syncHostRefMT()
    attachHostMT?.(hostMTRef, element)
    // PaintedSurface uses JSX spreads; on @lynx-js/react < 0.114.5 updateSpread
    // re-applies inline styles before re-binding main-thread:ref on the same node.
    const { isNewNode, isFirstAttach, styleResetByReact } =
      syncMainThreadStyleKeyMT(
        surfaceSyncMTRef.current,
        element,
        renderedStyleKey,
        true,
      )
    if ((isNewNode && !isFirstAttach) || styleResetByReact) {
      surfaceStylesMTRef.current.surfaceHeight = ''
      surfaceStylesMTRef.current.surfaceTranslateY = null
    }
    bindPositionListenerMT()
    registerSurfaceLifecycleMT()
    pluginMTRef?.current?.onSurfaceAttach(
      element,
      isNewNode,
      isFirstAttach,
      styleResetByReact,
    )
    updateSurfaceMT()
    if (!horizontal && movingSurfaceMTRef?.current) {
      onSurfaceReadyMT?.()
    }
  }

  function setSheetMTRef(
    element: MainThread.Element | null,
    renderedStyleKey?: string,
  ) {
    'main thread'
    if (!movingSurfaceMTRef) return
    movingSurfaceMTRef.current = element
    if (horizontal) {
      surfaceMTRef.current = element
    }
    if (!element) {
      if (horizontal) {
        pluginMTRef?.current?.onSurfaceAttach(null, false, false, false)
      }
      maybeUnbindPositionListenerMT()
      return
    }
    surfaceOpsMTRef.current = {
      updateSurface: updateSurfaceMT,
      settle: settleSurfaceMT,
      bindPosition: bindPositionListenerMT,
    }
    syncHostRefMT()
    if (horizontal) {
      attachHostMT?.(hostMTRef, element)
    }
    bindPositionListenerMT(true)
    registerSurfaceLifecycleMT()
    // Horizontal sheets render the moving container with JSX spreads, whereas
    // vertical MoverView has no spreads and relies on SetAttribute deep-equal.
    const { isNewNode, isFirstAttach, styleResetByReact } =
      syncMainThreadStyleKeyMT(
        movingSyncMTRef.current,
        element,
        renderedStyleKey,
        horizontal,
      )
    if ((isNewNode && !isFirstAttach) || styleResetByReact) {
      surfaceStylesMTRef.current.translation = ''
      surfaceStylesMTRef.current.moverOverflow = 'visible'
      surfaceStylesMTRef.current.moverCornerKey = ''
      surfaceStylesMTRef.current.moverHeight = ''
    }
    if (horizontal) {
      pluginMTRef?.current?.onSurfaceAttach(
        element,
        isNewNode,
        isFirstAttach,
        styleResetByReact,
      )
    } else {
      pluginMTRef?.current?.onMoverAttach(
        isNewNode,
        isFirstAttach,
        styleResetByReact,
      )
    }
    updateSurfaceMT()
    if (horizontal || surfaceMTRef.current) {
      onSurfaceReadyMT?.()
    }
  }

  function setViewportMTRef(
    element: MainThread.Element | null,
    renderedViewportHeight?: string,
  ) {
    'main thread'
    viewportMTRef.current = element
    if (!element) {
      return
    }
    syncHostRefMT()
    const { isNewNode, styleResetByReact } = syncMainThreadStyleKeyMT(
      viewportSyncMTRef.current,
      element,
      renderedViewportHeight,
    )
    if (isNewNode || styleResetByReact) {
      if (renderedViewportHeight === undefined) {
        const initHeight = isBottom
          ? Math.min(
            maxSnapSize,
            Math.max(
              0,
              viewportSizeMTRef.current.height
                - bodyHubMTRef.current.settledBottom,
            ),
          )
          : maxSnapSize
        surfaceStylesMTRef.current.viewportHeight = `${initHeight}px`
      } else {
        surfaceStylesMTRef.current.viewportHeight = renderedViewportHeight
      }
    }
    surfaceOpsMTRef.current?.updateSurface()
  }

  function isSurfaceReadyMT() {
    'main thread'
    if (horizontal) {
      return Boolean(movingSurfaceMTRef?.current)
    }
    return Boolean(surfaceMTRef.current && movingSurfaceMTRef?.current)
  }

  const bodyContext = useMemo<SheetBodyContextValue>(
    () => ({
      resolvedSide,
      enableRTL,
      viewportWidth: screenWidth,
      viewportHeight: screenHeight,
      maxSnapSize,
      hasFitSnapPoint,
      fitMinSize,
      fitMaxSize,
      initialBottomInset,
      hubMTRef: bodyHubMTRef,
    }),
    [
      resolvedSide,
      enableRTL,
      screenWidth,
      screenHeight,
      maxSnapSize,
      hasFitSnapPoint,
      fitMinSize,
      fitMaxSize,
      initialBottomInset,
      bodyHubMTRef,
    ],
  )

  return {
    setSheetMTRef,
    setSurfaceMTRef,
    setViewportMTRef,
    isSurfaceReadyMT,
    settleSurfaceMT,
    openSurfaceMT,
    dragSurfaceMT,
    getViewportSizeMT,
    measureBodyParentMT,
    measureSurfaceMT,
    hasFitBodyMT,
    updateSurfaceMT,
    bodyHubMTRef,
    bodyContext,
  }
}
