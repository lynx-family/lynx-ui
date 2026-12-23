// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { useMainThreadRef, useMemo } from '@lynx-js/react'

import type { ActiveSheetScrollGesture } from '../context'
import { SheetGestureContext } from '../context'
import { useSheetContentController } from '../hooks/useSheetContentController'
import {
  useSheetNativeScrollGesture,
  useSheetPanGesture,
} from '../hooks/useSheetGestures'
import { SheetSurface } from '../SheetSurface'
import type { SheetNestedScrollContentProps } from '../types'

/**
 * A SheetContent replacement that coordinates sheet dragging and native scrolling.
 * It creates one coordinated native scroll gesture and exposes that same
 * gesture through both its render prop and useSheetScrollGesture().
 */
export function SheetNestedScrollContent(props: SheetNestedScrollContentProps) {
  const {
    children,
    gestureConfig,
    gestureRelations,
    scrollHandoff = true,
    ...surfaceProps
  } = props
  const { context, positioner, effectiveRubberBand, snap, snapPoints } =
    useSheetContentController(surfaceProps)
  const activeScrollMTRef = useMainThreadRef<ActiveSheetScrollGesture | null>(
    null,
  )
  const {
    gesture: sheetGesture,
    finishTouchMT,
    sheetDraggingMTRef,
  } = useSheetPanGesture({
    side: context.side,
    enableRTL: context.enableRTL,
    dragDisabled: context.dragDisabled,
    rubberBand: effectiveRubberBand,
    enableDragToClose: context.enableDragToClose,
    dismissThreshold: context.dismissThreshold,
    gestureConfig,
    gestureRelations,
    scrollHandoff,
    activeScrollMTRef,
    yRef: snap.yRef,
    viewportSize: snap.viewportSize,
    sheetSizeMTRef: snap.sheetSizeMTRef,
    getResolvedSnapOffsets: snap.getResolvedSnapOffsets,
    onGestureStartMT: snap.interruptAnimationMT,
    onGestureEndMT: snap.resumeAnimationMT,
    onDragStartMT: snap.onDragStartMT,
    onDragRebaseMT: snap.onDragRebaseMT,
    onDragEndSnapMT: snap.onDragEndSnapMT,
    onDragEndCloseMT: snap.onDragEndCloseMT,
    onReleaseAtMaxMT: snap.releaseAtMaxSnapMT,
    canSettleHandoffMT: snap.canSettleHandoffMT,
  })
  const scrollGesture = useSheetNativeScrollGesture({
    sheetGesture,
    minDistance: gestureConfig?.minDistance,
    contentDragEnabled: !context.handleOnly && !context.dragDisabled
      && (gestureConfig?.enabled ?? true),
    scrollHandoff,
    activeScrollMTRef,
    resolvedSide: context.resolvedSide,
    position: snap.yRef,
    sheetDraggingMTRef,
    getResolvedSnapOffsets: snap.getResolvedSnapOffsets,
    onScrollEndMT: cancelled => {
      'main thread'
      finishTouchMT(cancelled)
      snap.resumeAnimationMT()
    },
  })
  const dragEnabled = !context.dragDisabled && (gestureConfig?.enabled ?? true)
  const resolvedChildren = typeof children === 'function'
    ? children({ scrollGesture })
    : children

  const gestureContext = useMemo(
    () => ({
      sheetGesture,
      scrollGesture,
      activeScrollMTRef,
    }),
    [sheetGesture, scrollGesture, activeScrollMTRef],
  )
  const dragHandlers = useMemo(
    () => ({ gesture: dragEnabled ? sheetGesture : undefined }),
    [dragEnabled, sheetGesture],
  )

  return (
    <SheetGestureContext.Provider value={gestureContext}>
      <SheetSurface
        {...surfaceProps}
        dragHandlers={dragHandlers}
        sheetGesture={dragEnabled ? sheetGesture : undefined}
        resolvedSide={context.resolvedSide}
        enableRTL={context.enableRTL}
        handleOnly={context.handleOnly}
        snapPoints={snapPoints}
        maxSnapSize={snap.maxSnapSize}
        fitMaxSize={snap.fitMaxSize}
        screenWidth={snap.screenWidth}
        screenHeight={snap.screenHeight}
        positioner={positioner}
        footerContext={snap.footerContext}
        bodyContext={snap.bodyContext}
        measureSurfaceMT={snap.measureSurfaceMT}
        setSurfaceMTRef={snap.setSurfaceMTRef}
        setViewportMTRef={snap.setViewportMTRef}
        setSheetMTRef={snap.setSheetMTRef}
        onNativeAnimationStartMT={snap.onNativeAnimationStartMT}
        onNativeAnimationCancelMT={snap.onNativeAnimationCancelMT}
        setContentMTRef={snap.setContentMTRef}
        handleSheetLayoutChangeMT={snap.handleSheetLayoutChangeMT}
      >
        {resolvedChildren}
      </SheetSurface>
    </SheetGestureContext.Provider>
  )
}
