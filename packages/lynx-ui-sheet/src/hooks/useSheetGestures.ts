// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { useMainThreadRef, useRef } from '@lynx-js/react'
import type { MainThreadRef } from '@lynx-js/react'

import { NativeGesture, PanGesture } from '@lynx-js/gesture-runtime'
import type {
  GestureKind,
  NativeGestureChangeEvent,
  PanGestureChangeEvent,
  StateManager,
} from '@lynx-js/gesture-runtime'
import type { MotionValue } from '@lynx-js/motion/mini'

import type { ActiveSheetScrollGesture } from '../context'
import { useSheetGestureContext } from '../context'
import type {
  SheetGestureConfig,
  SheetGestureRelations,
  SheetScrollHandoff,
  SheetSide,
} from '../types'
import {
  clamp,
  findNearestSnap,
  getDefaultRubberBand,
  getNextMainAxisOffset,
  resolveSheetSide,
} from '../utils'
import {
  parseScrollInfoAtEnd,
  parseScrollInfoAtStart,
  reconcileSheetGestureRelations,
  setupSheetScrollGestureRelations,
} from './gestureRelations'
import type { ScrollBoundaryInfo } from './gestureRelations'
import {
  normalizeSheetScrollHandoff,
  resolveNestedScrollOwner,
} from './nestedScroll'
import { createSheetDragState, moveSheetDrag } from './sheetDrag'
import type { SheetDragState } from './sheetDrag'
import { getSheetScrollGesture } from './sheetScrollGesture'
import type { SnappingOptions } from './useSnap'

interface UseSheetPanGestureOptions {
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
  activeScrollMTRef: MainThreadRef<ActiveSheetScrollGesture | null>
  yRef: MainThreadRef<MotionValue<number>>
  viewportSize: number
  sheetSizeMTRef: MainThreadRef<number>
  getResolvedSnapOffsets: () => number[]
  onGestureStartMT?: () => void
  onGestureEndMT?: () => void
  onDragStartMT: () => void
  onDragRebaseMT?: () => void
  onDragEndSnapMT: (
    index: number,
    opts?: { animationConfig?: SnappingOptions['animationConfig'] },
  ) => void
  onDragEndCloseMT: (
    opts?: { animationConfig?: SnappingOptions['animationConfig'] },
  ) => void
  onReleaseAtMaxMT?: (index: number) => void
  canSettleHandoffMT?: () => boolean
}

interface UseSheetNativeScrollGestureOptions {
  sheetGesture: GestureKind
  contentDragEnabled?: boolean
  scrollHandoff?: SheetScrollHandoff
  minDistance?: number
  activeScrollMTRef: MainThreadRef<ActiveSheetScrollGesture | null>
  resolvedSide: 'top' | 'bottom' | 'left' | 'right'
  position: MainThreadRef<MotionValue<number>>
  sheetDraggingMTRef: MainThreadRef<boolean>
  getResolvedSnapOffsets: () => number[]
  onScrollEndMT?: (cancelled: boolean) => void
}

function getMainAxisGestureCoordinate(
  side: 'top' | 'bottom' | 'left' | 'right',
  params: { pageX: number, pageY: number },
) {
  'main thread'
  return side === 'left' || side === 'right' ? params.pageX : params.pageY
}

function resolveMaximumPosition(offsets: number[]) {
  'main thread'
  const valid = offsets.filter(offset => offset !== -1)
  return valid.length > 0 ? Math.max(...valid) : 0
}

function serializeRubberBandKey(
  rubberBand: boolean | number | { coeff?: number, max?: number },
): string {
  if (typeof rubberBand !== 'object' || rubberBand === null) {
    return String(rubberBand)
  }
  return `obj:${rubberBand.coeff ?? ''}:${rubberBand.max ?? ''}`
}

function serializeRelationsKey(relations?: SheetGestureRelations): string {
  if (!relations) return ''
  const toIds = (list?: GestureKind[]) =>
    (list ?? []).map(entry => String((entry as { id?: number })?.id ?? '?'))
      .join(',')
  return `${toIds(relations.waitFor)}|${toIds(relations.continueWith)}|${
    toIds(relations.simultaneousWith)
  }`
}

/**
 * Maintain a gesture recognizer across renders without relying on
 * `@lynx-js/gesture-runtime`'s `BaseGesture.clone()`, whose `Object.assign`
 * leaves cloned arrow methods (`externalSimultaneous`, `enabled`, etc.) bound
 * to the initial instance. Re-instantiating via `new Ctor(prev)` whenever the
 * serialized dependency key changes preserves `id` and binds fresh methods.
 */
function useSheetGestureRecognizer<T>(
  Ctor: new(prev?: T) => T,
  key: string,
): T {
  const gestureRef = useRef<T | null>(null)
  const keyRef = useRef<string | null>(null)
  if (!gestureRef.current) {
    gestureRef.current = new Ctor()
    keyRef.current = key
  } else if (keyRef.current !== key) {
    const prev = gestureRef.current
    const next = new Ctor(prev)
    const prevId = (prev as { id?: number }).id
    if (prevId !== undefined && (next as { id?: number }).id !== undefined) {
      ;(next as { id: number }).id = prevId
    }
    gestureRef.current = next
    keyRef.current = key
  }
  return gestureRef.current
}

export function useSheetPanGesture({
  side = 'bottom',
  enableRTL = false,
  dragDisabled = false,
  rubberBand,
  enableDragToClose = true,
  dismissThreshold = 0.15,
  flingEnabled = true,
  flingDeceleration = 2000,
  flingMinVelocity = 200,
  gestureConfig,
  gestureRelations,
  scrollHandoff = true,
  activeScrollMTRef,
  yRef,
  viewportSize,
  sheetSizeMTRef,
  getResolvedSnapOffsets,
  onGestureStartMT,
  onGestureEndMT,
  onDragStartMT,
  onDragRebaseMT,
  onDragEndSnapMT,
  onDragEndCloseMT,
  onReleaseAtMaxMT,
  canSettleHandoffMT,
}: UseSheetPanGestureOptions) {
  const resolvedSide = resolveSheetSide(side, enableRTL)
  const collapseAtEnd = resolvedSide === 'top' || resolvedSide === 'left'
  const effectiveRubberBand = rubberBand ?? getDefaultRubberBand(resolvedSide)
  const lastCoordinateMTRef = useMainThreadRef(0)
  const draggingMTRef = useMainThreadRef(false)
  const needsSettlementMTRef = useMainThreadRef(false)
  const notifiedDragStartMTRef = useMainThreadRef(false)
  const dragStateMTRef = useMainThreadRef<SheetDragState | null>(null)
  const handedOffAtMaxMTRef = useMainThreadRef(false)
  const interactionStartedMTRef = useMainThreadRef(false)
  const scrollDragFloorMTRef = useMainThreadRef<number | undefined>(undefined)
  const sawNonCollapseEdgeMTRef = useMainThreadRef(false)
  const originMTRef = useMainThreadRef({ pageX: 0, pageY: 0 })
  const dragEnabled = !dragDisabled && (gestureConfig?.enabled ?? true)
  const minDistance = gestureConfig?.minDistance ?? 3
  const normalizedScrollHandoff = normalizeSheetScrollHandoff(scrollHandoff)
  const panKey = `${resolvedSide}|${String(collapseAtEnd)}|${
    String(dragEnabled)
  }|${String(minDistance)}|${serializeRubberBandKey(effectiveRubberBand)}|${
    String(enableDragToClose)
  }|${String(dismissThreshold)}|${String(flingEnabled)}|${
    String(flingDeceleration)
  }|${String(flingMinVelocity)}|${normalizedScrollHandoff}|${
    String(viewportSize)
  }|${serializeRelationsKey(gestureRelations)}`
  const pan = useSheetGestureRecognizer(
    PanGesture as unknown as new(prev?: PanGesture) => PanGesture,
    panKey,
  )

  function finishTouchMT(cancelled = false) {
    'main thread'
    const started = interactionStartedMTRef.current
    interactionStartedMTRef.current = false
    notifiedDragStartMTRef.current = false
    // Recognizer completion is not physical release. Native touch-up can call
    // this too, after a related recognizer has failed or handed off the drag.
    if (started && !activeScrollMTRef.current) onGestureEndMT?.()
    const wasDragging = draggingMTRef.current
    const needsSettlement = needsSettlementMTRef.current
    draggingMTRef.current = false
    needsSettlementMTRef.current = false
    dragStateMTRef.current = null
    const handedOffAtMax = handedOffAtMaxMTRef.current
    handedOffAtMaxMTRef.current = false
    scrollDragFloorMTRef.current = undefined
    sawNonCollapseEdgeMTRef.current = false
    if (!wasDragging) {
      if (canSettleHandoffMT && !canSettleHandoffMT()) {
        return
      }
      if (handedOffAtMax) {
        const offsets = getResolvedSnapOffsets()
        const maximumPosition = resolveMaximumPosition(offsets)
        const index = offsets.indexOf(maximumPosition)
        if (index >= 0) onReleaseAtMaxMT?.(index)
        return
      }
      if (!needsSettlement) {
        return
      }
    }
    const offsets = getResolvedSnapOffsets()
    const valid = offsets.filter(offset => offset !== -1)
    if (valid.length === 0) return
    const current = yRef.current.get()
    if (cancelled || !wasDragging) yRef.current.updateVelocity(0)
    const velocity = cancelled || !wasDragging ? 0 : yRef.current.getVelocity()
    const min = Math.min(...valid)
    const dismissLine = Math.max(min - dismissThreshold * viewportSize, 0)
    const isOpeningFling = flingEnabled && velocity >= flingMinVelocity
    // Match raw-touch recovery when an opening fling starts in the dismiss zone.
    if (
      !cancelled && enableDragToClose && current <= dismissLine
      && !isOpeningFling
    ) {
      onDragEndCloseMT()
      return
    }
    const bound = Math.max(sheetSizeMTRef.current, ...valid)
    let target = current
    if (flingEnabled && Math.abs(velocity) >= flingMinVelocity) {
      const travel = velocity * Math.abs(velocity) / (2 * flingDeceleration)
      target = clamp(current + travel, bound)
    }
    const isClosingFling = !cancelled
      && flingEnabled
      && velocity <= -flingMinVelocity
    const preferOpenSnap = (isOpeningFling || cancelled)
      && valid.some(offset => offset > 0)
    let candidates = offsets
    if (preferOpenSnap) {
      candidates = offsets.filter(offset => offset > 0)
    } else if (isClosingFling && enableDragToClose && !offsets.includes(0)) {
      candidates = [...offsets, 0]
    }
    const nearest = findNearestSnap(target, candidates, bound)
    if (nearest.value === 0 && isClosingFling && enableDragToClose) {
      onDragEndCloseMT()
      return
    }
    onDragEndSnapMT(
      candidates === offsets
        ? nearest.index
        : offsets.indexOf(candidates[nearest.index]),
    )
  }

  pan
    .enabled(dragEnabled)
    .minDistance(minDistance)
    .onTouchesDown(() => {
      'main thread'
      dragStateMTRef.current = null
      scrollDragFloorMTRef.current = undefined
      sawNonCollapseEdgeMTRef.current = false
    })
    .onBegin(event => {
      'main thread'
      originMTRef.current = {
        pageX: event.params.pageX,
        pageY: event.params.pageY,
      }
      lastCoordinateMTRef.current = getMainAxisGestureCoordinate(
        resolvedSide,
        event.params,
      )
      draggingMTRef.current = false
      needsSettlementMTRef.current = false
      notifiedDragStartMTRef.current = false
      dragStateMTRef.current = null
      handedOffAtMaxMTRef.current = false
      interactionStartedMTRef.current = false
      scrollDragFloorMTRef.current = undefined
      const initialScroll = activeScrollMTRef.current
      const initialEdge = collapseAtEnd
        ? initialScroll?.atEnd
        : initialScroll?.atStart
      sawNonCollapseEdgeMTRef.current =
        initialScroll?.scrolledFromCollapseEdge === true
        || initialEdge === false
    })
    .onUpdate((event: PanGestureChangeEvent, manager: StateManager) => {
      'main thread'
      if (!dragEnabled) {
        draggingMTRef.current = false
        manager.fail()
        return
      }
      const horizontal = resolvedSide === 'left' || resolvedSide === 'right'
      const dx = Math.abs(event.params.pageX - originMTRef.current.pageX)
      const dy = Math.abs(event.params.pageY - originMTRef.current.pageY)
      if (
        !interactionStartedMTRef.current && (horizontal ? dy > dx : dx > dy)
      ) {
        manager.fail()
        return
      }
      const coordinate = getMainAxisGestureCoordinate(
        resolvedSide,
        event.params,
      )
      const rawDelta = coordinate - lastCoordinateMTRef.current
      lastCoordinateMTRef.current = coordinate
      const current = yRef.current.get()
      const delta = getNextMainAxisOffset(resolvedSide, 0, rawDelta)
      const offsets = getResolvedSnapOffsets()
      const scroll = activeScrollMTRef.current
      // Gesture runtimes may emit stationary updates while a related native
      // gesture is still resolving. A zero delta carries no ownership intent.
      if (delta === 0) return
      const maximumPosition = scroll
        ? resolveMaximumPosition(offsets)
        : undefined
      if (scroll) {
        const collapseBoundary = collapseAtEnd ? scroll.atEnd : scroll.atStart
        if (
          collapseBoundary === false
          || scroll.scrolledFromCollapseEdge === true
        ) {
          sawNonCollapseEdgeMTRef.current = true
        }
      } else {
        scrollDragFloorMTRef.current = undefined
      }
      const owner = scroll && maximumPosition !== undefined
        ? resolveNestedScrollOwner({
          delta,
          position: current,
          maximumPosition,
          sheetDragging: draggingMTRef.current,
          sheetDragFloor: scrollDragFloorMTRef.current,
          collapseAtEnd,
          contentAtStart: scroll.atStart,
          contentAtEnd: scroll.atEnd,
          scrolledFromCollapseEdge: sawNonCollapseEdgeMTRef.current,
          scrollHandoff: normalizedScrollHandoff,
        })
        : 'sheet'
      if (!interactionStartedMTRef.current) {
        interactionStartedMTRef.current = true
        // Let a released stretch settle while the new touch scrolls content.
        if (
          owner === 'sheet' || maximumPosition === undefined
          || current <= maximumPosition
        ) {
          onGestureStartMT?.()
        }
      }
      let handoffMaximum = maximumPosition
      if (scroll && maximumPosition !== undefined) {
        if (owner === 'content') {
          // Both recognizers stay active so reversals retain live boundaries.
          if (draggingMTRef.current && current === maximumPosition) {
            handedOffAtMaxMTRef.current = true
            needsSettlementMTRef.current = false
          }
          draggingMTRef.current = false
          dragStateMTRef.current = null
          scrollDragFloorMTRef.current = undefined
          if (scroll.consuming !== true) {
            scroll.manager?.consumeGesture(true)
            scroll.consuming = true
            activeScrollMTRef.current = scroll
          }
          return
        }
        // Keep resistance for short content or while unwinding an existing stretch.
        if (
          (scroll.atStart === true && scroll.atEnd === true)
          || current > maximumPosition
        ) {
          handoffMaximum = undefined
        }
        if (scroll.consuming !== false) {
          scroll.manager?.consumeGesture(false)
          scroll.consuming = false
          activeScrollMTRef.current = scroll
        }
      }

      if (!draggingMTRef.current) {
        draggingMTRef.current = true
        handedOffAtMaxMTRef.current = false
        needsSettlementMTRef.current = true
        scrollDragFloorMTRef.current = scroll && maximumPosition !== undefined
          ? Math.min(current, maximumPosition)
          : undefined
        if (!notifiedDragStartMTRef.current) {
          notifiedDragStartMTRef.current = true
          onDragStartMT()
        } else if (onDragRebaseMT) {
          onDragRebaseMT()
        } else {
          onDragStartMT()
        }
      }
      let dragPosition = yRef.current.get()
      let state = dragStateMTRef.current
      // Rebase after an external position change, but never feed resistance
      // or native-owned displacement back into the next raw Sheet movement.
      if (dragPosition !== state?.position) {
        if (state) {
          if (onDragRebaseMT) onDragRebaseMT()
          else onDragStartMT()
          dragPosition = yRef.current.get()
        }
        state = createSheetDragState(
          dragPosition,
          offsets,
          effectiveRubberBand,
          viewportSize,
          enableDragToClose,
        )
      }
      if (!state) return
      const handoffMinimum = scroll
          && (normalizedScrollHandoff === 'expand-only'
            || (normalizedScrollHandoff === 'edge-collapse'
              && sawNonCollapseEdgeMTRef.current))
        ? scrollDragFloorMTRef.current
        : undefined
      const next = moveSheetDrag(
        state,
        delta,
        handoffMaximum,
        handoffMinimum,
      )
      dragStateMTRef.current = next
      yRef.current.set(next.position)
    })
    .onTouchesUp((_event, manager) => {
      'main thread'
      finishTouchMT()
      manager?.end?.()
    })
    .onTouchesCancel((_event, manager) => {
      'main thread'
      finishTouchMT(true)
      manager?.end?.()
    })

  reconcileSheetGestureRelations(pan, gestureRelations)
  return { gesture: pan, finishTouchMT, sheetDraggingMTRef: draggingMTRef }
}

type NativeScrollParams =
  & Omit<NativeGestureChangeEvent['params'], 'isAtStart' | 'isAtEnd'>
  & {
    isAtStart?: boolean | number
    isAtEnd?: boolean | number
    scrollX?: number
    scrollY?: number
  }

function getDefaultScrollStartBoundary(
  resolvedSide: 'top' | 'bottom' | 'left' | 'right',
  params: NativeScrollParams,
): boolean | undefined {
  'main thread'
  const scrollOffset = resolvedSide === 'left' || resolvedSide === 'right'
    ? params.scrollX
    : params.scrollY
  if (params.isAtStart !== undefined) {
    return params.isAtStart === true || params.isAtStart === 1
  }
  return scrollOffset === undefined ? undefined : scrollOffset <= 0
}

function getDefaultScrollEndBoundary(
  params: NativeScrollParams,
): boolean | undefined {
  'main thread'
  if (params.isAtEnd === undefined) return undefined
  return params.isAtEnd === true || params.isAtEnd === 1
}

/** Create the NativeGesture shared by SheetNestedScrollContent descendants. */
export function useSheetNativeScrollGesture({
  sheetGesture,
  contentDragEnabled = true,
  scrollHandoff = true,
  minDistance = 3,
  activeScrollMTRef,
  resolvedSide,
  position,
  sheetDraggingMTRef,
  getResolvedSnapOffsets,
  onScrollEndMT,
}: UseSheetNativeScrollGestureOptions): NativeGesture {
  const normalizedScrollHandoff = normalizeSheetScrollHandoff(scrollHandoff)
  const collapseAtEnd = resolvedSide === 'top' || resolvedSide === 'left'
  const sheetGestureId = contentDragEnabled
    ? ((sheetGesture as { id?: number } | undefined)?.id ?? 'none')
    : 'disabled'
  const nativeKey = `${resolvedSide}|${String(collapseAtEnd)}|${
    String(contentDragEnabled)
  }|${normalizedScrollHandoff}|${String(minDistance)}|${String(sheetGestureId)}`
  const nativeGesture = useSheetGestureRecognizer(
    NativeGesture as unknown as new(prev?: NativeGesture) => NativeGesture,
    nativeKey,
  )
  const lastCoordinateMTRef = useMainThreadRef(0)
  const scrollOriginMTRef = useMainThreadRef({ pageX: 0, pageY: 0 })
  const mainAxisStartedMTRef = useMainThreadRef(false)
  const scrollStateMTRef = useMainThreadRef<ActiveSheetScrollGesture | null>(
    null,
  )

  nativeGesture
    .enabled(true)
    .onBegin((_, manager) => {
      'main thread'
      const state = scrollStateMTRef.current
      if (state?.consuming !== true) {
        manager.consumeGesture(true)
        if (state) {
          state.consuming = true
          scrollStateMTRef.current = state
          activeScrollMTRef.current = state
        }
      }
    })
    .onTouchesDown((event, manager) => {
      'main thread'
      const params = event.params as NativeScrollParams
      scrollOriginMTRef.current = { pageX: params.pageX, pageY: params.pageY }
      mainAxisStartedMTRef.current = false
      lastCoordinateMTRef.current = getMainAxisGestureCoordinate(
        resolvedSide,
        params,
      )
      // Prefer native boundary fields to asynchronous scroll-position queries.
      const boundaryFromParams = getDefaultScrollStartBoundary(
        resolvedSide,
        params,
      )
      const atEndFromParams = getDefaultScrollEndBoundary(params)
      const primaryBoundary = collapseAtEnd
        ? atEndFromParams
        : boundaryFromParams
      const capturedState: ActiveSheetScrollGesture = {
        manager,
        atStart: boundaryFromParams,
        atEnd: atEndFromParams,
        scrolledFromCollapseEdge: primaryBoundary === false,
        revision: 0,
      }
      scrollStateMTRef.current = capturedState
      activeScrollMTRef.current = capturedState
      // A cold query is only needed when the native event has no collapse boundary.
      // Never let it overwrite a newer observation or another touch/target.
      if (primaryBoundary !== undefined) return
      const target = event.currentTarget as
        | {
          invoke?: (m: string) => Promise<ScrollBoundaryInfo>
        }
        | null
        | undefined
      if (typeof target?.invoke !== 'function') return
      void target
        .invoke('getScrollInfo')
        .then((info) => {
          'main thread'
          const atStart = parseScrollInfoAtStart(resolvedSide, info)
          const atEnd = parseScrollInfoAtEnd(resolvedSide, info)
          if (atStart === undefined && atEnd === undefined) return
          if (
            scrollStateMTRef.current === capturedState
            && activeScrollMTRef.current === capturedState
            && capturedState.revision === 0
          ) {
            if (capturedState.atStart === undefined && atStart !== undefined) {
              capturedState.atStart = atStart
              if (!collapseAtEnd && atStart === false) {
                capturedState.scrolledFromCollapseEdge = true
              }
            }
            if (capturedState.atEnd === undefined && atEnd !== undefined) {
              capturedState.atEnd = atEnd
              if (collapseAtEnd && atEnd === false) {
                capturedState.scrolledFromCollapseEdge = true
              }
            }
            scrollStateMTRef.current = capturedState
            activeScrollMTRef.current = capturedState
          }
        })
        .catch(() => {
          'main thread'
        })
    })
    .onUpdate((event, manager) => {
      'main thread'
      const params = event.params as NativeScrollParams
      const boundaryFromParams = getDefaultScrollStartBoundary(
        resolvedSide,
        params,
      )
      const atEndFromParams = getDefaultScrollEndBoundary(params)
      const state = scrollStateMTRef.current
      if (!state) return
      // Only overwrite a boundary when gesture params explicitly supply a value.
      // Otherwise retain the boundary sampled by the native integration.
      if (boundaryFromParams !== undefined || atEndFromParams !== undefined) {
        if (boundaryFromParams !== undefined) {
          // A flipped observation (or a new true assertion) invalidates the
          // opposite stale boundary without wiping an earlier valid observation
          // when the opposite boundary is first reported as false.
          if (
            atEndFromParams === undefined
            && state.atStart !== boundaryFromParams
            && (state.atStart !== undefined || boundaryFromParams === true)
          ) {
            state.atEnd = undefined
          }
          state.atStart = boundaryFromParams
          if (!collapseAtEnd && boundaryFromParams === false) {
            state.scrolledFromCollapseEdge = true
          }
        }
        if (atEndFromParams !== undefined) {
          if (
            boundaryFromParams === undefined
            && state.atEnd !== atEndFromParams
            && (state.atEnd !== undefined || atEndFromParams === true)
          ) {
            state.atStart = undefined
          }
          state.atEnd = atEndFromParams
          if (collapseAtEnd && atEndFromParams === false) {
            state.scrolledFromCollapseEdge = true
          }
        }
        state.revision = (state.revision ?? 0) + 1
        scrollStateMTRef.current = state
        activeScrollMTRef.current = state
      }
      const horizontal = resolvedSide === 'left' || resolvedSide === 'right'
      const dx = Math.abs(params.pageX - scrollOriginMTRef.current.pageX)
      const dy = Math.abs(params.pageY - scrollOriginMTRef.current.pageY)
      // NativeGesture emits updates before the related PanGesture activates.
      // Keep boundary observations alive through the same recognition distance.
      if (
        contentDragEnabled && !mainAxisStartedMTRef.current
        && dx <= minDistance && dy <= minDistance
      ) {
        return
      }
      if (
        !contentDragEnabled
        || (!mainAxisStartedMTRef.current && (horizontal ? dy > dx : dx > dy))
      ) {
        if (state.consuming !== true) {
          manager.consumeGesture(true)
          state.consuming = true
          scrollStateMTRef.current = state
          activeScrollMTRef.current = state
        }
        if (contentDragEnabled) manager.fail()
        return
      }
      const coordinate = getMainAxisGestureCoordinate(resolvedSide, params)
      const rawDelta = coordinate - lastCoordinateMTRef.current
      lastCoordinateMTRef.current = coordinate
      // Keep the recognized axis across reversals, including through the origin.
      // Reclassifying there mistakes small sideways drift for a new child pan.
      if (rawDelta !== 0) {
        mainAxisStartedMTRef.current = true
      }
      const sheetDelta = getNextMainAxisOffset(resolvedSide, 0, rawDelta)
      if (sheetDelta === 0) return
      const offsets = getResolvedSnapOffsets()
      const maximumPosition = resolveMaximumPosition(offsets)
      const owner = resolveNestedScrollOwner({
        delta: sheetDelta,
        position: position.current.get(),
        maximumPosition,
        sheetDragging: sheetDraggingMTRef.current,
        collapseAtEnd,
        contentAtStart: state.atStart,
        contentAtEnd: state.atEnd,
        scrolledFromCollapseEdge: state.scrolledFromCollapseEdge,
        scrollHandoff: normalizedScrollHandoff,
      })
      if (owner === 'sheet' && state.consuming !== false) {
        manager.consumeGesture(false)
        state.consuming = false
        scrollStateMTRef.current = state
        activeScrollMTRef.current = state
      }
    })
    .onTouchesUp((_event, manager) => {
      'main thread'
      if (activeScrollMTRef.current === scrollStateMTRef.current) {
        activeScrollMTRef.current = null
      }
      scrollStateMTRef.current = null
      onScrollEndMT?.(false)
      manager?.end?.()
    })
    .onTouchesCancel((_event, manager) => {
      'main thread'
      if (activeScrollMTRef.current === scrollStateMTRef.current) {
        activeScrollMTRef.current = null
      }
      scrollStateMTRef.current = null
      onScrollEndMT?.(true)
      manager?.end?.()
    })

  setupSheetScrollGestureRelations(
    nativeGesture,
    contentDragEnabled ? sheetGesture : undefined,
  )
  return nativeGesture
}

/** Return the scroll gesture owned by the nearest SheetNestedScrollContent. */
export function useSheetScrollGesture(): NativeGesture {
  return getSheetScrollGesture(useSheetGestureContext())
}
