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

import type { MainThread } from '@lynx-js/types'

import type { SheetLayoutRect, SheetSurfaceBodyHubMT } from '../context'
import type { SheetViewportInsets } from '../types'
import { setElementStylesMT, syncMainThreadStyleKeyMT } from '../utils'
import type { MainThreadStyleSyncState, SheetResolvedSide } from '../utils'

export interface SheetBodyInsetsOptions {
  resolvedSide: SheetResolvedSide
  enableRTL: boolean
  screenWidth: number
  screenHeight: number
  maxSnapSize: number
  hasFitSnapPoint: boolean
  fitMinSize?: number
  fitMaxSize?: number
  hubMTRef?: MainThreadRef<SheetSurfaceBodyHubMT> | null
}

function hasAnyFiniteInset(insets: SheetViewportInsets | undefined) {
  'main thread'
  if (!insets) return false
  return Number.isFinite(insets.top)
    || Number.isFinite(insets.right)
    || Number.isFinite(insets.bottom)
    || Number.isFinite(insets.left)
    || Number.isFinite(insets.start)
    || Number.isFinite(insets.end)
}

function hasMainAxisBodyInsetsMT(
  insets: SheetViewportInsets | undefined,
  horizontal: boolean,
): boolean {
  'main thread'
  if (!insets) return false
  if (!horizontal) {
    return (
      (insets.top !== undefined
        && Number.isFinite(insets.top)
        && insets.top > 0)
      || (insets.bottom !== undefined
        && Number.isFinite(insets.bottom)
        && insets.bottom > 0)
    )
  }
  return (
    (insets.left !== undefined
      && Number.isFinite(insets.left)
      && insets.left > 0)
    || (insets.right !== undefined
      && Number.isFinite(insets.right)
      && insets.right > 0)
    || (insets.start !== undefined
      && Number.isFinite(insets.start)
      && insets.start > 0)
    || (insets.end !== undefined
      && Number.isFinite(insets.end)
      && insets.end > 0)
  )
}

function viewportOverlap(
  inset: number | undefined,
  distance: number,
  size: number,
) {
  'main thread'
  if (inset === undefined || !Number.isFinite(inset)) return 0
  return Math.min(size, Math.max(0, Math.max(0, inset) - distance))
}

function resolvePhysicalBodyInsets(
  insets: SheetViewportInsets,
  enableRTL: boolean,
) {
  'main thread'
  return {
    top: insets.top,
    bottom: insets.bottom,
    left: insets.left ?? (enableRTL ? insets.end : insets.start),
    right: insets.right ?? (enableRTL ? insets.start : insets.end),
  }
}

function resolveBodyLayout(
  rect: SheetLayoutRect,
  viewportWidth: number,
  viewportHeight: number,
  insets: SheetViewportInsets,
  enableRTL: boolean,
) {
  'main thread'
  const resolved = resolvePhysicalBodyInsets(insets, enableRTL)
  const left = viewportOverlap(resolved.left, rect.left, rect.width)
  const top = viewportOverlap(resolved.top, rect.top, rect.height)
  return {
    left,
    top,
    right: viewportOverlap(
      resolved.right,
      viewportWidth - rect.left - rect.width,
      rect.width - left,
    ),
    bottom: viewportOverlap(
      resolved.bottom,
      viewportHeight - rect.top - rect.height,
      rect.height - top,
    ),
  }
}

function resolveChildOffsetMT(
  childPos: number,
  parentPos: number | undefined,
  axisSpan: number,
): number {
  'main thread'
  const baseParent = parentPos ?? 0
  let delta = childPos - baseParent
  if (axisSpan > 0) {
    if (delta < -axisSpan * 0.5) {
      delta += axisSpan
    } else if (delta > axisSpan * 0.5) {
      delta -= axisSpan
    }
  }
  return Math.max(0, delta)
}

/**
 * Keep a `SheetBody` instance inside viewport safe-area boundaries across all
 * 4 sides using hardware `overflow: hidden` + `transform` (zero layout writes
 * during steady drags) and synchronous cross-axis clamping when panel
 * horizontal insets change. Subscribes per-instance to `SheetSurfaceBodyHubMT`
 * so multiple `SheetBody` regions work independently and the entire engine is
 * tree-shaken when `SheetBody` is unused.
 */
export function useSheetBodyInsets({
  resolvedSide,
  enableRTL,
  screenWidth,
  screenHeight,
  maxSnapSize,
  hasFitSnapPoint,
  fitMinSize,
  fitMaxSize,
  hubMTRef,
}: SheetBodyInsetsOptions) {
  const isBottom = resolvedSide === 'bottom'
  const horizontal = resolvedSide === 'left' || resolvedSide === 'right'
  const intrinsic = hasFitSnapPoint
  const fitSlotMaxSize = maxSnapSize === 0 ? fitMaxSize : undefined
  const subscriberIdMTRef = useMainThreadRef(0)
  const reportFitBodyMTRef = useMainThreadRef<
    ((allowStableParent?: boolean) => void) | null
  >(null)
  const bodyMTRef = useMainThreadRef<{
    element: MainThread.Element | null
    elementSync: MainThreadStyleSyncState
    clip: MainThread.Element | null
    clipSync: MainThreadStyleSyncState
    intrinsicWrapper: MainThread.Element | null
    insets: SheetViewportInsets | undefined
    outer: SheetLayoutRect
    horizontalPadding: number
    outerPendingParentSync: boolean
    appliedCross: string
    appliedCrossMode: 'abs' | 'pad' | null
    appliedIntrinsicBounds: string
    translatedMain: number | null
    clipSize: number | null
    clipOffset: number | null
    slot: MainThread.Element | null
    slotSync: MainThreadStyleSyncState
    natural: { width: number, height: number } | null
    expectedCross: number
    fitCrossSize: number
    fitViewportCross: number
    reservedSize: number
    parentEndOffset: number
    parentSizeBeforeReservation: number
    waitingForParent: boolean
    reportedMain: number
    pendingSurfaceWidth: number
  }>({
    element: null,
    elementSync: { nodeKey: null, styleKey: undefined },
    clip: null,
    clipSync: { nodeKey: null, styleKey: undefined },
    intrinsicWrapper: null,
    insets: undefined,
    outer: { left: 0, top: 0, width: -1, height: -1 },
    horizontalPadding: 0,
    outerPendingParentSync: false,
    appliedCross: '0/0',
    appliedCrossMode: null,
    appliedIntrinsicBounds: '/',
    translatedMain: null,
    clipSize: null,
    clipOffset: null,
    slot: null,
    slotSync: { nodeKey: null, styleKey: undefined },
    natural: null,
    expectedCross: -1,
    fitCrossSize: -1,
    fitViewportCross: horizontal ? screenHeight : screenWidth,
    reservedSize: 0,
    parentEndOffset: 0,
    parentSizeBeforeReservation: -1,
    waitingForParent: false,
    reportedMain: -1,
    pendingSurfaceWidth: -1,
  })

  function clearMainAxisOverridesMT() {
    'main thread'
    const body = bodyMTRef.current
    if (body.element && body.translatedMain !== null) {
      body.translatedMain = null
      setElementStylesMT(body.element, { transform: null })
    }
    const wrapper = body.intrinsicWrapper ?? body.element
    if (wrapper && body.appliedIntrinsicBounds !== '/') {
      body.appliedIntrinsicBounds = '/'
      setElementStylesMT(
        wrapper,
        horizontal
          ? { 'min-width': null, 'max-width': null }
          : { 'min-height': null, 'max-height': null },
      )
    }
    if (body.clip && (body.clipSize !== null || body.clipOffset !== null)) {
      body.clipSize = null
      body.clipOffset = null
      setElementStylesMT(
        body.clip,
        horizontal
          ? { width: null, transform: null }
          : { height: null, transform: null },
      )
    }
    if (body.slot && body.reservedSize > 0) {
      body.reservedSize = 0
      setElementStylesMT(
        body.slot,
        horizontal ? { width: null } : { height: null },
      )
    }
  }

  function reportFitBodyLayoutMT(allowStableParent = false) {
    'main thread'
    reportFitBodyMTRef.current = reportFitBodyLayoutMT
    const hub = hubMTRef?.current
    if (!hub) return
    const body = bodyMTRef.current
    const {
      slot,
      outer,
      expectedCross,
      fitCrossSize,
      reservedSize,
    } = body
    const parent = hub.parentRect
    const outerMain = horizontal ? outer.width : outer.height
    const parentMain = horizontal ? parent.width : parent.height
    if (
      !slot
      || !body.element
      || !hasMainAxisBodyInsetsMT(body.insets, horizontal)
      || outer.width < 0
      || outer.height < 0
      || fitCrossSize < 0
      || parentMain === undefined
      || Math.abs(expectedCross - fitCrossSize) > 1
      || Math.abs(outerMain - reservedSize) > 1
      || body.reportedMain === parentMain
    ) {
      return
    }
    if (
      !allowStableParent && parentMain === body.parentSizeBeforeReservation
    ) {
      if (body.waitingForParent) {
        return
      } else {
        if (typeof requestAnimationFrame === 'function') {
          body.waitingForParent = true
          requestAnimationFrame(() => {
            'main thread'
            bodyMTRef.current.waitingForParent = false
            reportFitBodyMTRef.current?.(true)
          })
          return
        }
      }
    }
    body.reportedMain = parentMain
    hub.onFitBodyLayout?.(parentMain)
  }

  function applyIntrinsicFitMT(params: {
    crossAvailable: number
    viewportCross: number
    availableSpan: number
    edgeInset: number
    reserveEdge: number | undefined
    parentStartOffset: number
    outerMain: number
    parentMain: number
    footer: number
  }) {
    'main thread'
    const hub = hubMTRef?.current
    const body = bodyMTRef.current
    const natural = body.natural
    const {
      crossAvailable,
      viewportCross,
      availableSpan,
      edgeInset,
      reserveEdge,
      parentStartOffset,
      outerMain,
      parentMain,
      footer,
    } = params
    body.expectedCross = crossAvailable
    const naturalCross = natural
      ? (horizontal ? natural.height : natural.width)
      : -1
    const naturalMain = natural
      ? (horizontal ? natural.width : natural.height)
      : 0
    const measuredAtCross = natural !== null
      && Math.abs(naturalCross - body.expectedCross) <= 1
    const compactCross = Math.abs(body.expectedCross - body.fitCrossSize) <= 1
    if (
      !body.slot || !measuredAtCross
      || (body.fitCrossSize >= 0 && !compactCross
        && body.fitViewportCross === viewportCross)
    ) {
      return
    }

    if (!compactCross) {
      body.fitCrossSize = body.expectedCross
      body.fitViewportCross = viewportCross
    }
    if (
      Math.abs(outerMain - body.reservedSize) <= 1
      && (body.reservedSize === 0
        || parentMain !== body.parentSizeBeforeReservation)
    ) {
      body.parentEndOffset = Math.max(
        0,
        parentMain - parentStartOffset - outerMain,
      )
    }
    const isPositiveReserve = naturalMain > 0
      || (fitMinSize !== undefined && fitMinSize > 0)
    const rawReserve = isPositiveReserve
        && reserveEdge !== undefined
        && Number.isFinite(reserveEdge)
      ? Math.max(0, reserveEdge) - edgeInset
        - (resolvedSide === 'bottom' || resolvedSide === 'right'
          ? footer + body.parentEndOffset
          : parentStartOffset)
      : 0
    const edgeReserve = Math.max(0, rawReserve)
    const overhead = edgeReserve + footer + parentStartOffset
      + body.parentEndOffset
    const effectiveMaxSpan = fitSlotMaxSize === undefined
      ? availableSpan
      : Math.min(availableSpan, fitSlotMaxSize)
    const contentMax = fitSlotMaxSize === undefined
      ? undefined
      : Math.max(0, effectiveMaxSpan - overhead)
    const contentMin = fitMinSize === undefined
      ? undefined
      : Math.max(0, Math.min(effectiveMaxSpan, fitMinSize) - overhead)
    const wrapper = body.intrinsicWrapper ?? body.element
    const boundsKey = `${contentMin ?? ''}/${contentMax ?? ''}`
    if (wrapper && boundsKey !== body.appliedIntrinsicBounds) {
      body.appliedIntrinsicBounds = boundsKey
      setElementStylesMT(
        wrapper,
        horizontal
          ? {
            'min-width': contentMin === undefined ? null : `${contentMin}px`,
            'max-width': contentMax === undefined ? null : `${contentMax}px`,
          }
          : {
            'min-height': contentMin === undefined ? null : `${contentMin}px`,
            'max-height': contentMax === undefined ? null : `${contentMax}px`,
          },
      )
    }
    const clampedNatural = Math.max(
      contentMin ?? 0,
      Math.min(contentMax ?? Number.POSITIVE_INFINITY, naturalMain),
    )
    const reservedSize = clampedNatural + edgeReserve
    const reservedChanged = Math.abs(reservedSize - body.reservedSize) > 0.01
    if (reservedChanged) {
      body.reservedSize = reservedSize
      body.parentSizeBeforeReservation = parentMain
      body.slot.setStyleProperties(
        horizontal
          ? { width: `${reservedSize}px` }
          : { height: `${reservedSize}px` },
      )
    }
    const unmeasuredSlot = Math.abs(outerMain - reservedSize) > 1
    if (
      (body.reportedMain < 0 || (reservedChanged && unmeasuredSlot))
      && reservedSize > 0
    ) {
      const predictedParentMain = reservedSize + parentStartOffset
        + body.parentEndOffset
      if (body.reportedMain !== predictedParentMain) {
        body.reportedMain = predictedParentMain
        hub?.onFitBodyLayout?.(predictedParentMain)
      }
    }
  }

  function applyBodyLayoutMT() {
    'main thread'
    const hub = hubMTRef?.current
    if (!hub) return
    const body = bodyMTRef.current
    const { element, outer, insets } = body
    if (
      (!hub.hasRange && !intrinsic)
      || !element
      || outer.width < 0
      || !insets
      || !hasAnyFiniteInset(insets)
    ) {
      return
    }
    const parent = hub.parentRect
    if (!parent.width || parent.height === undefined) return

    const horizontalOverride = horizontal ? null : hub.horizontalOverride
    if (horizontalOverride) {
      body.pendingSurfaceWidth = -1
    }
    const effectiveSurfaceLeft = horizontalOverride
      ? horizontalOverride.left
      : hub.surfaceLeft
    const effectiveOuterWidth = horizontalOverride
      ? Math.max(0, horizontalOverride.width - body.horizontalPadding)
      : (!horizontal && body.pendingSurfaceWidth >= 0
        ? Math.max(0, body.pendingSurfaceWidth - body.horizontalPadding)
        : outer.width)

    const start = hub.hasRange ? hub.rangeStart : 0
    const size = hub.hasRange
      ? hub.rangeSize
      : (horizontal ? outer.width : outer.height)
    const childOffsetLeft = resolveChildOffsetMT(
      outer.left,
      parent.left,
      screenWidth,
    )
    const childOffsetTop = resolveChildOffsetMT(
      outer.top,
      parent.top,
      screenHeight,
    )
    const left = horizontal
      ? start + childOffsetLeft
      : effectiveSurfaceLeft + childOffsetLeft
    const top = horizontal
      ? hub.surfaceTop + childOffsetTop
      : start + childOffsetTop
    const width = horizontal
      ? Math.max(0, size - parent.width + outer.width)
      : effectiveOuterWidth
    const height = horizontal
      ? outer.height
      : Math.max(0, size - parent.height + outer.height)
    const offsets = resolveBodyLayout(
      { left, top, width, height },
      screenWidth,
      screenHeight,
      insets,
      enableRTL,
    )
    const resolved = resolvePhysicalBodyInsets(insets, enableRTL)
    const intrinsicMain = intrinsic
      && hasMainAxisBodyInsetsMT(insets, horizontal)
    const crossMode: 'abs' | 'pad' = intrinsic && !intrinsicMain
      ? 'pad'
      : 'abs'
    const crossStart = horizontal ? offsets.top : offsets.left
    const crossEnd = horizontal ? offsets.bottom : offsets.right
    const crossKey = `${crossStart}/${crossEnd}`
    const switchingMode = body.appliedCrossMode !== null
      && body.appliedCrossMode !== crossMode
    let crossPatch: Record<string, string | null> | undefined
    if (switchingMode || crossKey !== body.appliedCross) {
      const startProp = horizontal
        ? (crossMode === 'pad' ? 'padding-top' : 'top')
        : (crossMode === 'pad' ? 'padding-left' : 'left')
      const endProp = horizontal
        ? (crossMode === 'pad' ? 'padding-bottom' : 'bottom')
        : (crossMode === 'pad' ? 'padding-right' : 'right')
      crossPatch = {
        [startProp]: `${crossStart}px`,
        [endProp]: `${crossEnd}px`,
      }
      if (switchingMode) {
        const oldStartProp = horizontal
          ? (body.appliedCrossMode === 'pad' ? 'padding-top' : 'top')
          : (body.appliedCrossMode === 'pad' ? 'padding-left' : 'left')
        const oldEndProp = horizontal
          ? (body.appliedCrossMode === 'pad' ? 'padding-bottom' : 'bottom')
          : (body.appliedCrossMode === 'pad' ? 'padding-right' : 'right')
        crossPatch[oldStartProp] = null
        crossPatch[oldEndProp] = null
      }
      body.appliedCross = crossKey
    }
    body.appliedCrossMode = crossMode

    if (intrinsic && !intrinsicMain) {
      clearMainAxisOverridesMT()
      if (crossPatch) {
        setElementStylesMT(element, crossPatch)
      }
      return
    }

    const isTrailingSide = isBottom || resolvedSide === 'right'
    const edgeInset = isBottom ? hub.settledBottom : 0
    const mainScreenSpan = horizontal ? screenWidth : screenHeight
    const crossScreenSpan = horizontal ? screenHeight : screenWidth
    const availableSpan = Math.max(0, mainScreenSpan - edgeInset)
    const crossAvailable = (horizontal ? height : width) - crossStart - crossEnd
    const parentStartOffset = horizontal ? childOffsetLeft : childOffsetTop
    const outerMain = horizontal ? outer.width : outer.height
    const parentMain = horizontal ? parent.width : parent.height
    const mainResolvedStart = horizontal ? resolved.left : resolved.top
    const mainResolvedEnd = horizontal ? resolved.right : resolved.bottom
    const mainOffsetStart = horizontal ? offsets.left : offsets.top
    const mainOffsetEnd = horizontal ? offsets.right : offsets.bottom
    const footer = isBottom && intrinsicMain
      ? Math.max(0, hub.footerHeightMTRef?.current ?? 0)
      : 0

    if (intrinsicMain) {
      applyIntrinsicFitMT({
        crossAvailable,
        viewportCross: crossScreenSpan,
        availableSpan,
        edgeInset,
        reserveEdge: isTrailingSide ? mainResolvedEnd : mainResolvedStart,
        parentStartOffset,
        outerMain,
        parentMain,
        footer,
      })
    } else {
      const wrapper = body.intrinsicWrapper ?? body.element
      if (wrapper && body.appliedIntrinsicBounds !== '/') {
        body.appliedIntrinsicBounds = '/'
        setElementStylesMT(
          wrapper,
          horizontal
            ? { 'min-width': null, 'max-width': null }
            : { 'min-height': null, 'max-height': null },
        )
      }
      if (body.slot && body.reservedSize > 0) {
        body.reservedSize = 0
        setElementStylesMT(
          body.slot,
          horizontal ? { width: null } : { height: null },
        )
      }
    }

    const pendingReservation = intrinsicMain
      && body.reservedSize > 0
      && Math.abs(outerMain - body.reservedSize) > 1
    const effectiveOuterMain = pendingReservation
      ? body.reservedSize
      : outerMain
    const effectiveParentMain = pendingReservation
      ? parentStartOffset + body.reservedSize + body.parentEndOffset
      : parentMain
    const panelMainSize = Math.max(
      0,
      Math.min(
        availableSpan,
        Math.max(maxSnapSize, intrinsicMain ? effectiveParentMain + footer : 0),
      ),
    )
    const settledStart = isTrailingSide
      ? availableSpan - panelMainSize + parentStartOffset
      : edgeInset + parentStartOffset
    const settledMain = Math.max(
      0,
      panelMainSize - footer - effectiveParentMain + effectiveOuterMain,
    )
    const startInset = viewportOverlap(
      mainResolvedStart,
      settledStart,
      settledMain,
    )
    const endInset = viewportOverlap(
      mainResolvedEnd,
      mainScreenSpan - settledStart - settledMain,
      settledMain - startInset,
    )
    const viewportMain = Math.max(0, settledMain - startInset - endInset)
    const visibleMain = Math.max(
      0,
      Math.min(
        viewportMain,
        (horizontal ? width : height) - mainOffsetStart - mainOffsetEnd,
      ),
    )
    const bodyMainOffset = viewportMain - visibleMain
    const clipMainOffset = mainOffsetStart - bodyMainOffset
    const clip = body.clip
    const matchesDefaultClipSize = !intrinsicMain
      && startInset === 0
      && endInset === 0
      && Math.abs(viewportMain - outerMain) <= 0.5
    const nextClipSize = matchesDefaultClipSize ? null : viewportMain
    if (
      clip
      && (body.clipSize !== nextClipSize || body.clipOffset !== clipMainOffset)
    ) {
      const sizeChanged = body.clipSize !== nextClipSize
      const offsetChanged = body.clipOffset !== clipMainOffset
      body.clipSize = nextClipSize
      body.clipOffset = clipMainOffset
      clip.setStyleProperties({
        ...(sizeChanged
          ? {
            [horizontal ? 'width' : 'height']: nextClipSize === null
              ? '100%'
              : `${nextClipSize}px`,
          }
          : {}),
        ...(offsetChanged
          ? {
            transform: `${
              horizontal ? 'translateX' : 'translateY'
            }(${clipMainOffset}px)`,
          }
          : {}),
      })
    }
    const positionChanged = body.translatedMain !== bodyMainOffset
    body.translatedMain = bodyMainOffset
    const mainTranslateValue = `${
      horizontal ? 'translateX' : 'translateY'
    }(${bodyMainOffset}px)`
    if (crossPatch || positionChanged) {
      setElementStylesMT(element, {
        ...crossPatch,
        ...(positionChanged ? { transform: mainTranslateValue } : {}),
      })
    }
    if (intrinsicMain) reportFitBodyLayoutMT()
  }

  function syncHorizontalPaddingMT(fromOuter: boolean) {
    'main thread'
    const hub = hubMTRef?.current
    if (!hub) return
    const body = bodyMTRef.current
    const parentWidth = hub.parentRect.width
    const outerWidth = body.outer.width
    const horizontalOverride = horizontal ? null : hub.horizontalOverride
    const expectedParentWidth = horizontalOverride
      ? horizontalOverride.width
      : (body.pendingSurfaceWidth >= 0 ? body.pendingSurfaceWidth : undefined)
    const parentMatches = parentWidth !== undefined
      && (expectedParentWidth === undefined
        || Math.abs(parentWidth - expectedParentWidth) <= 1)
    if (fromOuter) {
      if (parentMatches && parentWidth >= outerWidth) {
        body.horizontalPadding = parentWidth - outerWidth
        body.outerPendingParentSync = false
      } else {
        body.outerPendingParentSync = true
      }
    } else if (
      body.outerPendingParentSync && parentMatches && outerWidth >= 0
      && parentWidth >= outerWidth
    ) {
      body.horizontalPadding = parentWidth - outerWidth
      body.outerPendingParentSync = false
    }
    if (
      !body.outerPendingParentSync
      && body.pendingSurfaceWidth >= 0
      && parentWidth !== undefined
      && outerWidth >= 0
      && Math.abs(parentWidth - body.pendingSurfaceWidth) <= 1
      && Math.abs(
          outerWidth
            - Math.max(0, body.pendingSurfaceWidth - body.horizontalPadding),
        ) <= 1
    ) {
      body.pendingSurfaceWidth = -1
    }
  }

  function handleParentLayoutMT() {
    'main thread'
    syncHorizontalPaddingMT(false)
    applyBodyLayoutMT()
  }

  function syncSurfaceOriginLeftMT(
    _left: number,
    pendingSurfaceWidth?: number,
  ) {
    'main thread'
    bodyMTRef.current.pendingSurfaceWidth = pendingSurfaceWidth ?? -1
  }

  function hasFitBodyMT() {
    'main thread'
    return intrinsic
      && hasMainAxisBodyInsetsMT(bodyMTRef.current.insets, horizontal)
      && bodyMTRef.current.slot !== null
  }

  function ensureSubscribedMT() {
    'main thread'
    const hub = hubMTRef?.current
    if (!hub) return
    if (subscriberIdMTRef.current === 0) {
      subscriberIdMTRef.current = ++hub.nextId
    }
    const id = subscriberIdMTRef.current
    const entry = {
      id,
      onUpdate: applyBodyLayoutMT,
      onSurfaceOriginLeft: syncSurfaceOriginLeftMT,
      onParentLayout: handleParentLayoutMT,
      isFitBody: hasFitBodyMT,
    }
    const existingIndex = hub.subscribers.findIndex(sub => sub.id === id)
    if (existingIndex === -1) {
      hub.subscribers.push(entry)
      if (!hub.hasRange) {
        hub.requestSurfaceUpdate?.()
      }
    } else {
      hub.subscribers[existingIndex] = entry
    }
  }

  function maybeUnsubscribeMT() {
    'main thread'
    const body = bodyMTRef.current
    if (body.element !== null || body.slot !== null || body.clip !== null) {
      return
    }
    const hub = hubMTRef?.current
    const id = subscriberIdMTRef.current
    if (!hub || id === 0) return
    const index = hub.subscribers.findIndex(sub => sub.id === id)
    if (index !== -1) {
      hub.subscribers.splice(index, 1)
    }
  }

  function clearDisabledOverridesMT() {
    'main thread'
    const body = bodyMTRef.current
    if (body.element && body.appliedCrossMode !== null) {
      setElementStylesMT(
        body.element,
        body.appliedCrossMode === 'pad'
          ? (horizontal
            ? { 'padding-top': null, 'padding-bottom': null }
            : { 'padding-left': null, 'padding-right': null })
          : (horizontal
            ? { top: null, bottom: null }
            : { left: null, right: null }),
      )
      body.appliedCrossMode = null
      body.appliedCross = '0/0'
    }
    clearMainAxisOverridesMT()
  }

  function measureBodyMT(
    { left = 0, top = 0, width = 0, height = 0 }: Partial<SheetLayoutRect>,
  ) {
    'main thread'
    const body = bodyMTRef.current
    const outer = body.outer
    if (
      outer.left === left
      && outer.top === top
      && outer.width === width
      && outer.height === height
    ) {
      return
    }
    outer.left = left
    outer.top = top
    outer.width = width
    outer.height = height
    syncHorizontalPaddingMT(true)
    applyBodyLayoutMT()
  }

  function setBodyMTRef(
    element: MainThread.Element | null,
    insets: SheetViewportInsets | undefined,
    bodyStyleKey?: string,
  ) {
    'main thread'
    const body = bodyMTRef.current
    if (!element) {
      if (
        (body.element as { element?: unknown } | null)?.element === undefined
      ) {
        body.elementSync.nodeKey = null
      }
      body.element = null
      maybeUnsubscribeMT()
      return
    }
    ensureSubscribedMT()
    const { isNewNode, styleResetByReact } = syncMainThreadStyleKeyMT(
      body.elementSync,
      element,
      bodyStyleKey,
    )
    const active = hasAnyFiniteInset(insets)
    const normalizedInsets = active ? insets : undefined
    const sameWidthInsets = body.insets?.left === normalizedInsets?.left
      && body.insets?.right === normalizedInsets?.right
      && body.insets?.start === normalizedInsets?.start
      && body.insets?.end === normalizedInsets?.end
    if (
      !isNewNode
      && !styleResetByReact
      && body.element === element
      && sameWidthInsets
      && body.insets?.top === normalizedInsets?.top
      && body.insets?.bottom === normalizedInsets?.bottom
      && Boolean(body.insets) === Boolean(normalizedInsets)
    ) {
      return
    }
    if (isNewNode) {
      body.reportedMain = -1
      body.appliedCrossMode = null
    }
    if (isNewNode) {
      body.appliedCross = '0/0'
      body.appliedIntrinsicBounds = '/'
      body.translatedMain = null
    } else if (styleResetByReact) {
      body.appliedCross = '0/0'
      body.translatedMain = null
      if (
        body.intrinsicWrapper === null
        && intrinsic
        && hasMainAxisBodyInsetsMT(normalizedInsets, horizontal)
      ) {
        body.appliedIntrinsicBounds = '/'
      }
    }
    if (!sameWidthInsets) body.fitCrossSize = -1
    body.element = element
    body.insets = normalizedInsets
    if (!normalizedInsets) {
      clearDisabledOverridesMT()
      return
    }
    applyBodyLayoutMT()
  }

  function setBodySlotMTRef(
    element: MainThread.Element | null,
    slotStyleKey?: string,
  ) {
    'main thread'
    const body = bodyMTRef.current
    if (!element) {
      if (body.slot === null) return
      body.slot = null
      maybeUnsubscribeMT()
      return
    }
    const { isNewNode, styleResetByReact } = syncMainThreadStyleKeyMT(
      body.slotSync,
      element,
      slotStyleKey,
    )
    if (!isNewNode && !styleResetByReact && body.slot === element) return
    body.slot = element
    ensureSubscribedMT()
    if (
      intrinsic
      && hasMainAxisBodyInsetsMT(body.insets, horizontal)
      && body.reservedSize > 0
    ) {
      element.setStyleProperties(
        horizontal
          ? { width: `${body.reservedSize}px` }
          : { height: `${body.reservedSize}px` },
      )
    }
    hubMTRef?.current?.requestSurfaceUpdate?.()
  }

  function setBodyIntrinsicMTRef(element: MainThread.Element | null) {
    'main thread'
    const body = bodyMTRef.current
    if (body.intrinsicWrapper === element) return
    body.intrinsicWrapper = element
    body.appliedIntrinsicBounds = '/'
    if (element) applyBodyLayoutMT()
  }

  function setBodyClipMTRef(
    element: MainThread.Element | null,
    seededClipSize: number | null = null,
    clipStyleKey?: string,
  ) {
    'main thread'
    const body = bodyMTRef.current
    body.clip = element
    if (!element) {
      maybeUnsubscribeMT()
      return
    }
    ensureSubscribedMT()
    const { isNewNode, styleResetByReact } = syncMainThreadStyleKeyMT(
      body.clipSync,
      element,
      clipStyleKey,
    )
    if (isNewNode || styleResetByReact) {
      body.clipSize = seededClipSize
      body.clipOffset = null
    }
    applyBodyLayoutMT()
  }

  function measureIntrinsicBodyMT(
    { width = 0, height = 0 }: Partial<SheetLayoutRect>,
  ) {
    'main thread'
    bodyMTRef.current.natural = { width, height }
    applyBodyLayoutMT()
  }

  const hostSyncKey = `${resolvedSide}|${
    String(enableRTL)
  }|${screenWidth}|${screenHeight}|${maxSnapSize}|${String(hasFitSnapPoint)}|${
    fitMinSize ?? ''
  }|${fitMaxSize ?? ''}`
  const lastHostSyncKeyRef = useRef(hostSyncKey)

  useEffect(() => {
    if (lastHostSyncKeyRef.current === hostSyncKey) return
    lastHostSyncKeyRef.current = hostSyncKey
    if (!hubMTRef) return
    runOnMainThread(() => {
      'main thread'
      const body = bodyMTRef.current
      if (!intrinsic || !hasMainAxisBodyInsetsMT(body.insets, horizontal)) {
        clearMainAxisOverridesMT()
      }
      if (body.element || body.slot || body.clip) {
        ensureSubscribedMT()
        applyBodyLayoutMT()
      }
    })()
  }, [hostSyncKey, hubMTRef, intrinsic])

  return useMemo(
    () => ({
      applyBodyLayoutMT,
      measureBodyMT,
      setBodyMTRef,
      setBodySlotMTRef,
      setBodyIntrinsicMTRef,
      setBodyClipMTRef,
      measureIntrinsicBodyMT,
      hasFitBodyMT,
      syncSurfaceOriginLeftMT,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Keep MainThread worklet identities stable across unchanged host geometry.
    [hostSyncKey, hubMTRef],
  )
}
