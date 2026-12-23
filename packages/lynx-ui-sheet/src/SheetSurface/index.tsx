// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { useMemo, useRef } from '@lynx-js/react'

import type { GestureKind } from '@lynx-js/gesture-runtime'
import type { MainThread } from '@lynx-js/types'

import {
  SheetBodyContext,
  SheetDragContext,
  SheetFooterContext,
  getInternalSheetSurface,
} from '../context'
import type {
  SheetBodyContextValue,
  SheetDragContextValue,
  SheetFooterContextValue,
  SheetPositionerDimensions,
  SheetSurfaceRenderSeed,
} from '../context'
import type { SheetContentProps, SheetSnapPoint } from '../types'
import { serializeStyleKey } from '../utils'
import { isFitSnapPoint } from '../utils/direction'

export interface SheetSurfaceProps extends SheetContentProps {
  onNativeAnimationCancelMT?: (event: MainThread.AnimationEvent) => void
  onNativeAnimationStartMT?: (event: MainThread.AnimationEvent) => void
  dragHandlers: SheetDragContextValue['dragHandlers']
  sheetGesture?: GestureKind
  resolvedSide: 'top' | 'bottom' | 'left' | 'right'
  enableRTL: boolean
  handleOnly?: boolean
  snapPoints: SheetSnapPoint[]
  maxSnapSize: number
  fitMaxSize?: number
  screenWidth: number
  screenHeight?: number
  positioner?: SheetPositionerDimensions | null
  footerContext: SheetFooterContextValue
  bodyContext: SheetBodyContextValue
  measureSurfaceMT: (event: MainThread.LayoutChangeEvent) => void
  setSurfaceMTRef: (
    element: MainThread.Element | null,
    renderedStyleKey?: string,
  ) => void
  setViewportMTRef: (
    element: MainThread.Element | null,
    renderedViewportHeight?: string,
  ) => void
  setSheetMTRef: (
    element: MainThread.Element | null,
    renderedStyleKey?: string,
  ) => void
  setContentMTRef: (element: MainThread.Element | null) => void
  handleSheetLayoutChangeMT: (event: {
    detail?: { height?: number, width?: number }
    params?: { height?: number, width?: number }
  }) => void
}

export function SheetSurface(props: SheetSurfaceProps) {
  const {
    children,
    className,
    style,
    innerClassName,
    innerStyle,
    surfaceViewProps,
    innerViewProps,
    surface,
    snapAnimation: _snapAnimation,
    enterAnimation: _enterAnimation,
    exitAnimation: _exitAnimation,
    dragHandlers,
    sheetGesture,
    resolvedSide,
    enableRTL,
    handleOnly,
    snapPoints,
    maxSnapSize,
    fitMaxSize,
    screenWidth,
    screenHeight,
    positioner,
    footerContext,
    bodyContext,
    measureSurfaceMT,
    setSurfaceMTRef,
    setViewportMTRef,
    setSheetMTRef,
    setContentMTRef,
    handleSheetLayoutChangeMT,
  } = props
  const isHorizontal = resolvedSide === 'left' || resolvedSide === 'right'
  const isTop = resolvedSide === 'top'
  const isBottom = resolvedSide === 'bottom'
  const hasFitSnapPoint = snapPoints.some(point => isFitSnapPoint(point))
  const dragOnContent = isHorizontal && !handleOnly
  const dragOnSurface = !isHorizontal && !handleOnly
  const sheetDragContext = useMemo(
    () => ({
      dragHandlers: sheetGesture && !handleOnly ? {} : dragHandlers,
    }),
    [sheetGesture, handleOnly, dragHandlers],
  )

  const internalSurface = getInternalSheetSurface(surface)
  const mountSeedRef = useRef<SheetSurfaceRenderSeed | null | undefined>(
    undefined,
  )
  if (mountSeedRef.current === undefined) {
    mountSeedRef.current = internalSurface
      ? internalSurface.resolveRenderSeed(resolvedSide, screenWidth, enableRTL)
      : null
  }
  const seed = mountSeedRef.current
  const initialCornerStyle = seed?.cornerStyle
  const initialCornerStyleKey = serializeStyleKey(initialCornerStyle)
  const styleKey = serializeStyleKey(
    style,
  )
  const innerStyleKey = serializeStyleKey(
    innerStyle,
  )
  const initialLeft = seed?.horizontalBounds?.left
  const initialWidth = seed?.horizontalBounds?.width
  const initialBottomInset = isBottom ? (seed?.bottomInset ?? 0) : 0
  const initialViewportHeight = isBottom && screenHeight !== undefined
    ? Math.min(maxSnapSize, Math.max(0, screenHeight - initialBottomInset))
    : maxSnapSize

  const horizontalPaintedStyle = useMemo(
    () => ({
      position: 'absolute' as const,
      top: 0,
      ...(resolvedSide === 'left'
        ? { right: '100%' }
        : { left: '100%' }),
      width: screenWidth ? `${screenWidth * 1.5}px` : '150vw',
      height: screenHeight ? `${screenHeight}px` : '100vh',
      overflow: 'hidden' as const,
      ...style,
      ...initialCornerStyle,
      transition: 'none',
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Preserve inline style object identity when primitive values match.
    [resolvedSide, screenWidth, screenHeight, styleKey, initialCornerStyleKey],
  )
  const verticalPaintedStyle = useMemo(
    () => ({
      position: 'relative' as const,
      width: '100%',
      ...(isTop
        ? {
          display: 'flex' as const,
          flexDirection: 'column' as const,
          justifyContent: 'flex-end' as const,
        }
        : {}),
      ...style,
      ...initialCornerStyle,
      height: screenHeight
        ? `${screenHeight * 1.5}px`
        : '150vh',
      overflow: 'hidden' as const,
      pointerEvents: 'auto' as const,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Preserve inline style object identity when primitive values match.
    [isTop, screenHeight, styleKey, initialCornerStyleKey],
  )
  const paintedStyleKey = serializeStyleKey(
    isHorizontal ? horizontalPaintedStyle : verticalPaintedStyle,
  )

  const setVerticalPaintedRefMT = useMemo(
    () => (element: MainThread.Element | null) => {
      'main thread'
      if (element) {
        setSurfaceMTRef(element, paintedStyleKey)
      } else {
        setSurfaceMTRef(null)
      }
    },
    [setSurfaceMTRef, paintedStyleKey],
  )

  const setHorizontalSheetRefMT = useMemo(
    () => (element: MainThread.Element | null) => {
      'main thread'
      if (element) {
        setSheetMTRef(element, paintedStyleKey)
      } else {
        setSheetMTRef(null)
      }
    },
    [setSheetMTRef, paintedStyleKey],
  )

  const movementHeight = screenHeight
    ? `${screenHeight * 1.5}px`
    : (positioner?.height
      ? `${positioner.height * 1.5}px`
      : '150vh')
  const verticalMovementStyle = useMemo(
    () => ({
      position: 'absolute' as const,
      left: 0,
      ...(isTop
        ? {
          bottom: '100%',
          display: 'flex' as const,
          flexDirection: 'column' as const,
          justifyContent: 'flex-end' as const,
        }
        : { top: '100%' }),
      width: initialWidth === undefined ? '100%' : `${initialWidth}px`,
      ...(initialLeft === undefined
        ? {}
        : { transform: `translate(${initialLeft}px, 0px)` }),
      height: movementHeight,
      overflow: 'visible' as const,
      pointerEvents: 'none' as const,
      transition: 'none',
    }),
    [isTop, initialWidth, initialLeft, movementHeight],
  )
  const movementStyleKey = serializeStyleKey(verticalMovementStyle)

  const setVerticalSheetRefMT = useMemo(
    () => (element: MainThread.Element | null) => {
      'main thread'
      if (element) {
        setSheetMTRef(element, movementStyleKey)
      } else {
        setSheetMTRef(null)
      }
    },
    [setSheetMTRef, movementStyleKey],
  )

  const viewportHeightStyle = hasFitSnapPoint
    ? ''
    : `${initialViewportHeight}px`
  const viewportStyle = useMemo(
    () => ({
      width: '100%',
      ...(hasFitSnapPoint
        ? {}
        : { height: `${initialViewportHeight}px` }),
    }),
    [hasFitSnapPoint, initialViewportHeight],
  )
  const contentStyle = useMemo(
    () =>
      isHorizontal
        ? {
          position: 'absolute' as const,
          top: 0,
          bottom: 0,
          ...(resolvedSide === 'left' ? { right: 0 } : { left: 0 }),
          height: '100%',
          pointerEvents: 'auto' as const,
          ...(hasFitSnapPoint && maxSnapSize === 0 && fitMaxSize !== undefined
            ? { maxWidth: `${fitMaxSize}px` }
            : {}),
          ...innerStyle,
          ...(hasFitSnapPoint ? {} : { width: `${maxSnapSize}px` }),
        }
        : {
          width: '100%',
          position: 'relative' as const,
          pointerEvents: 'auto' as const,
          ...(hasFitSnapPoint && maxSnapSize === 0 && fitMaxSize !== undefined
            ? { maxHeight: `${fitMaxSize}px` }
            : {}),
          ...innerStyle,
          ...(hasFitSnapPoint ? {} : { height: '100%' }),
        },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Preserve inline style object identity when primitive values match.
    [
      isHorizontal,
      resolvedSide,
      hasFitSnapPoint,
      maxSnapSize,
      fitMaxSize,
      innerStyleKey,
    ],
  )

  const setViewportRefMT = useMemo(
    () => (element: MainThread.Element | null) => {
      'main thread'
      if (element) {
        setViewportMTRef(element, viewportHeightStyle)
      } else {
        setViewportMTRef(null)
      }
    },
    [setViewportMTRef, viewportHeightStyle],
  )

  const content = (
    <view
      {...innerViewProps}
      className={innerClassName}
      style={contentStyle}
      event-through={false}
      implicit-animation='false'
      main-thread:ref={setContentMTRef}
      main-thread:gesture={dragOnContent ? sheetGesture : undefined}
      main-thread:bindtouchstart={dragOnContent
        ? dragHandlers.handleTouchStartMT
        : undefined}
      main-thread:bindtouchmove={dragOnContent
        ? dragHandlers.handleTouchMoveMT
        : undefined}
      main-thread:bindtouchcancel={dragOnContent
        ? dragHandlers.handleTouchCancelMT
        : undefined}
      main-thread:bindtouchend={dragOnContent
        ? dragHandlers.handleTouchEndMT
        : undefined}
      main-thread:bindlayoutchange={handleSheetLayoutChangeMT}
    >
      <SheetDragContext.Provider value={sheetDragContext}>
        <SheetFooterContext.Provider value={footerContext}>
          <SheetBodyContext.Provider value={bodyContext}>
            {children}
          </SheetBodyContext.Provider>
        </SheetFooterContext.Provider>
      </SheetDragContext.Provider>
    </view>
  )

  if (isHorizontal) {
    return (
      <view
        implicit-animation='false'
        {...surfaceViewProps}
        className={className}
        style={horizontalPaintedStyle}
        main-thread:ref={setHorizontalSheetRefMT}
        event-through={true}
        main-thread:bindlayoutchange={measureSurfaceMT}
      >
        {content}
      </view>
    )
  }

  return (
    <view
      style={verticalMovementStyle}
      main-thread:ref={setVerticalSheetRefMT}
      enable-new-animator={props.onNativeAnimationStartMT ? true : undefined}
      main-thread:bindanimationstart={props.onNativeAnimationStartMT}
      main-thread:bindanimationcancel={props.onNativeAnimationCancelMT}
      flatten={false}
      implicit-animation='false'
      event-through={true}
    >
      <view
        implicit-animation='false'
        {...surfaceViewProps}
        className={className}
        style={verticalPaintedStyle}
        main-thread:ref={setVerticalPaintedRefMT}
        main-thread:bindlayoutchange={measureSurfaceMT}
        enable-new-animator={true}
        event-through={false}
        main-thread:gesture={dragOnSurface ? sheetGesture : undefined}
        main-thread:bindtouchstart={dragOnSurface
          ? dragHandlers.handleTouchStartMT
          : undefined}
        main-thread:bindtouchmove={dragOnSurface
          ? dragHandlers.handleTouchMoveMT
          : undefined}
        main-thread:bindtouchcancel={dragOnSurface
          ? dragHandlers.handleTouchCancelMT
          : undefined}
        main-thread:bindtouchend={dragOnSurface
          ? dragHandlers.handleTouchEndMT
          : undefined}
      >
        <view
          style={viewportStyle}
          main-thread:ref={setViewportRefMT}
          implicit-animation='false'
          event-through={true}
        >
          {content}
        </view>
      </view>
    </view>
  )
}
