// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from '@lynx-js/react'

import type { LayoutChangeEvent } from '@lynx-js/types'
import { clsx } from 'clsx'

import {
  SheetContext,
  SheetInPositionerContext,
  SheetPositionerContext,
} from '../context'
import type { SheetPositionerDimensions } from '../context'
import type { SheetPositionerProps } from '../types'
import { getDefaultScreenSize } from '../utils/direction'

function resolveInsetPx(value: number | undefined): number {
  return value !== undefined && Number.isFinite(value) ? Math.max(0, value) : 0
}

/** Establish local layout and calculation bounds, synchronously or via auto-measurement. */
export function SheetPositioner(props: SheetPositionerProps) {
  const {
    insets,
    width,
    height,
    onSizeChange,
    children,
    className,
    style,
    positionerProps,
  } = props
  if (width !== undefined && (!Number.isFinite(width) || width <= 0)) {
    throw new Error('SheetPositioner width must be a positive pixel number')
  }
  if (height !== undefined && (!Number.isFinite(height) || height <= 0)) {
    throw new Error('SheetPositioner height must be a positive pixel number')
  }
  const sheetContext = useContext(SheetContext)
  const enableRTL = Boolean(sheetContext?.enableRTL)
  const rawLeft = insets?.left ?? (enableRTL ? insets?.end : insets?.start)
  const rawRight = insets?.right ?? (enableRTL ? insets?.start : insets?.end)
  const rawTop = insets?.top
  const rawBottom = insets?.bottom
  const hasLeftInset = rawLeft !== undefined && Number.isFinite(rawLeft)
  const hasRightInset = rawRight !== undefined && Number.isFinite(rawRight)
  const hasTopInset = rawTop !== undefined && Number.isFinite(rawTop)
  const hasBottomInset = rawBottom !== undefined && Number.isFinite(rawBottom)
  const insetLeft = resolveInsetPx(rawLeft)
  const insetRight = resolveInsetPx(rawRight)
  const insetTop = resolveInsetPx(rawTop)
  const insetBottom = resolveInsetPx(rawBottom)
  const hasHorizontalInset = hasLeftInset || hasRightInset
  const hasVerticalInset = hasTopInset || hasBottomInset
  const insetX = width === undefined ? insetLeft + insetRight : 0
  const insetY = height === undefined ? insetTop + insetBottom : 0
  const anchorRightOnly = width !== undefined && hasRightInset && !hasLeftInset
  const anchorBottomOnly = height !== undefined && hasBottomInset
    && !hasTopInset
  const insetKey = `${insetLeft}|${insetRight}|${insetTop}|${insetBottom}`
  const isPureAutoOrInsetViewport = width === undefined
    && height === undefined
    && !className
    && !style
  const [, forceOuterBackdropSync] = useReducer(
    (count: number) => count + 1,
    0,
  )
  const hasOuterBackdrop = Boolean(sheetContext?.hasOuterBackdropRef?.current)
  const renderedOuterBackdropRef = useRef(hasOuterBackdrop)
  renderedOuterBackdropRef.current = hasOuterBackdrop
  const backdropActive = Boolean(sheetContext?.mounted || sheetContext?.show)
  const outerBackdropTapMTRef = sheetContext?.outerBackdropTapMTRef
  const sizeCacheRef = isPureAutoOrInsetViewport
    ? sheetContext?.positionerSizeCacheRef
    : undefined
  const defaultScreen = getDefaultScreenSize()
  const hostKey = `${sheetContext?.screenWidth ?? defaultScreen.width}x${
    sheetContext?.screenHeight ?? defaultScreen.height
  }:${insetKey}`
  const cachedSize = sizeCacheRef?.current?.hostKey === hostKey
    ? { width: sizeCacheRef.current.width, height: sizeCacheRef.current.height }
    : null

  const [measured, setMeasured] = useState<
    { key: string, width: number, height: number } | null
  >(() => (cachedSize ? { key: insetKey, ...cachedSize } : null))
  const validMeasured = measured?.key === insetKey ? measured : null
  const effectiveMeasured = validMeasured ?? cachedSize
  const resolvedWidth = width ?? effectiveMeasured?.width
  const resolvedHeight = height ?? effectiveMeasured?.height
  const dimensions = useMemo<SheetPositionerDimensions | null>(
    () => {
      if (resolvedWidth !== undefined && resolvedHeight !== undefined) {
        return { width: resolvedWidth, height: resolvedHeight }
      }
      if (
        resolvedWidth !== undefined
        || resolvedHeight !== undefined
        || insetX > 0
        || insetY > 0
      ) {
        return {
          ...(resolvedWidth === undefined ? {} : { width: resolvedWidth }),
          ...(resolvedHeight === undefined ? {} : { height: resolvedHeight }),
          ...(resolvedWidth === undefined && insetX > 0 ? { insetX } : {}),
          ...(resolvedHeight === undefined && insetY > 0 ? { insetY } : {}),
        }
      }
      return null
    },
    [resolvedWidth, resolvedHeight, insetX, insetY],
  )
  const onSizeChangeRef = useRef(onSizeChange)
  onSizeChangeRef.current = onSizeChange
  const lastNotifiedRef = useRef<{ width: number, height: number } | null>(null)
  const needsMeasure = width === undefined || height === undefined

  useEffect(() => {
    if (
      dimensions?.width === undefined
      || dimensions.height === undefined
    ) return
    const previous = lastNotifiedRef.current
    if (
      previous?.width === dimensions.width
      && previous.height === dimensions.height
    ) return
    const nextSize = { width: dimensions.width, height: dimensions.height }
    lastNotifiedRef.current = nextSize
    onSizeChangeRef.current?.(nextSize)
  }, [dimensions])

  function handleLayoutChange(event: LayoutChangeEvent) {
    const { width: nextWidth, height: nextHeight } = event.detail
    if (nextWidth > 0 && nextHeight > 0) {
      if (sizeCacheRef) {
        sizeCacheRef.current = { hostKey, width: nextWidth, height: nextHeight }
      }
      const expectedWidth = Math.max(
        0,
        (sheetContext?.screenWidth ?? defaultScreen.width) - insetX,
      )
      const expectedHeight = Math.max(
        0,
        (sheetContext?.screenHeight ?? defaultScreen.height) - insetY,
      )
      if (
        effectiveMeasured === null
        && isPureAutoOrInsetViewport
        && Math.abs(nextWidth - expectedWidth) < 0.5
        && Math.abs(nextHeight - expectedHeight) < 0.5
      ) {
        const previous = lastNotifiedRef.current
        if (
          previous?.width !== nextWidth
          || previous.height !== nextHeight
        ) {
          const nextSize = { width: nextWidth, height: nextHeight }
          lastNotifiedRef.current = nextSize
          onSizeChangeRef.current?.(nextSize)
        }
        positionerProps?.bindlayoutchange?.(event)
        return
      }
      setMeasured(previous =>
        previous?.key === insetKey
          && previous.width === nextWidth
          && previous.height === nextHeight
          ? previous
          : { key: insetKey, width: nextWidth, height: nextHeight }
      )
    }
    positionerProps?.bindlayoutchange?.(event)
  }

  useEffect(() => {
    const subscribe = sheetContext?.subscribeOuterBackdrop
    const hasOuterRef = sheetContext?.hasOuterBackdropRef
    if (!subscribe || !hasOuterRef) return
    const sync = () => {
      if (Boolean(hasOuterRef.current) !== renderedOuterBackdropRef.current) {
        forceOuterBackdropSync()
      }
    }
    sync()
    return subscribe(sync)
  }, [sheetContext?.subscribeOuterBackdrop, sheetContext?.hasOuterBackdropRef])

  function handleOuterBackdropTapMT() {
    'main thread'
    outerBackdropTapMTRef?.current?.()
  }

  return (
    <SheetPositionerContext.Provider value={dimensions}>
      <view
        {...positionerProps}
        className={clsx('lynx-ui-sheet__positioner', className)}
        style={{
          position: 'absolute',
          pointerEvents: 'none',
          ...(hasHorizontalInset
            ? {}
            : (width === undefined ? { left: 0, right: 0 } : { left: 0 })),
          ...(hasVerticalInset
            ? {}
            : (height === undefined ? { top: 0, bottom: 0 } : { top: 0 })),
          ...style,
          ...(width === undefined
            ? (hasHorizontalInset
              ? { left: `${insetLeft}px`, right: `${insetRight}px` }
              : {})
            : {
              ...(hasHorizontalInset
                ? (anchorRightOnly
                  ? { right: `${insetRight}px` }
                  : { left: `${insetLeft}px` })
                : {}),
              width: `${width}px`,
            }),
          ...(height === undefined
            ? (hasVerticalInset
              ? { top: `${insetTop}px`, bottom: `${insetBottom}px` }
              : {})
            : {
              ...(hasVerticalInset
                ? (anchorBottomOnly
                  ? { bottom: `${insetBottom}px` }
                  : { top: `${insetTop}px` })
                : {}),
              height: `${height}px`,
            }),
          overflow: 'hidden',
        }}
        event-through={true}
        bindlayoutchange={needsMeasure
          ? handleLayoutChange
          : positionerProps?.bindlayoutchange}
      >
        {hasOuterBackdrop
          ? (
            <view
              className='lynx-ui-sheet__positioner-backdrop-target'
              user-interaction-enabled={backdropActive}
              event-through={!backdropActive}
              main-thread:bindtap={handleOuterBackdropTapMT}
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                right: 0,
                bottom: 0,
                pointerEvents: backdropActive ? 'auto' : 'none',
              }}
            />
          )
          : null}
        <SheetInPositionerContext.Provider value={true}>
          {children}
        </SheetInPositionerContext.Provider>
      </view>
    </SheetPositionerContext.Provider>
  )
}
