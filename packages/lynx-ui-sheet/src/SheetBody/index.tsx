// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  runOnMainThread,
  useContext,
  useEffect,
  useMainThreadRef,
  useMemo,
  useRef,
} from '@lynx-js/react'

import type { MainThread } from '@lynx-js/types'

import { SheetBodyContext } from '../context'
import { useSheetBodyInsets } from '../hooks/useSheetBodyInsets'
import type { SheetBodyProps } from '../types'
import type { SheetResolvedSide } from '../utils'
import { hasMainAxisBodyInsets, serializeStyleKey } from '../utils'

function normalizeInset(value: number | undefined): number {
  return value !== undefined && Number.isFinite(value) ? Math.max(0, value) : 0
}

function resolveSeededClipSize(params: {
  horizontal: boolean
  resolvedSide: SheetResolvedSide
  enableRTL: boolean
  viewportSpan: number
  maxSnapSize: number
  initialBottomInset: number
  insets: SheetBodyProps['viewportInsets']
}): number | null {
  const {
    horizontal,
    resolvedSide,
    enableRTL,
    viewportSpan,
    maxSnapSize,
    initialBottomInset,
    insets,
  } = params
  if (!insets || maxSnapSize <= 0 || viewportSpan <= 0) return null
  const startInset = normalizeInset(
    horizontal
      ? (insets.left ?? (enableRTL ? insets.end : insets.start))
      : insets.top,
  )
  const endInset = normalizeInset(
    horizontal
      ? (insets.right ?? (enableRTL ? insets.start : insets.end))
      : insets.bottom,
  )
  const edgeInset = resolvedSide === 'bottom' ? initialBottomInset : 0
  const availableSpan = Math.max(0, viewportSpan - edgeInset)
  const panelSize = Math.max(0, Math.min(availableSpan, maxSnapSize))
  const settledStart = resolvedSide === 'right' || resolvedSide === 'bottom'
    ? availableSpan - panelSize
    : edgeInset
  const startOverlap = Math.min(
    panelSize,
    Math.max(0, startInset - settledStart),
  )
  const endOverlap = Math.min(
    panelSize - startOverlap,
    Math.max(0, endInset - (viewportSpan - settledStart - panelSize)),
  )
  return startOverlap > 0 || endOverlap > 0
    ? panelSize - startOverlap - endOverlap
    : null
}

/**
 * Keep body content inside local Sheet viewport safe-area boundaries while
 * preserving a constant view hierarchy so children never remount when insets
 * or snap configurations change.
 */
export function SheetBody(
  { children, className, style, viewportInsets, bodyViewProps }: SheetBodyProps,
) {
  const context = useContext(SheetBodyContext)
  const elementMTRef = useMainThreadRef<MainThread.Element | null>(null)
  const resolvedSide = context?.resolvedSide ?? 'bottom'
  const enableRTL = context?.enableRTL ?? false
  const viewportWidth = context?.viewportWidth ?? 0
  const viewportHeight = context?.viewportHeight ?? 0
  const maxSnapSize = context?.maxSnapSize ?? 0
  const hasFitSnapPoint = context?.hasFitSnapPoint ?? false
  const initialBottomInset = context?.initialBottomInset ?? 0
  const horizontal = resolvedSide === 'left' || resolvedSide === 'right'

  const {
    measureBodyMT,
    measureIntrinsicBodyMT,
    setBodyMTRef,
    setBodySlotMTRef,
    setBodyClipMTRef,
  } = useSheetBodyInsets({
    resolvedSide,
    enableRTL,
    screenWidth: viewportWidth,
    screenHeight: viewportHeight,
    maxSnapSize,
    hasFitSnapPoint,
    fitMinSize: context?.fitMinSize,
    fitMaxSize: context?.fitMaxSize,
    hubMTRef: context?.hubMTRef,
  })

  const top = viewportInsets?.top
  const right = viewportInsets?.right
  const bottom = viewportInsets?.bottom
  const left = viewportInsets?.left
  const start = viewportInsets?.start
  const end = viewportInsets?.end
  const hasActiveInsets = Number.isFinite(top)
    || Number.isFinite(right)
    || Number.isFinite(bottom)
    || Number.isFinite(left)
    || Number.isFinite(start)
    || Number.isFinite(end)
  const enabled = Boolean(context && hasActiveInsets)
  const hasMainAxisInsets = Boolean(
    context && hasMainAxisBodyInsets(viewportInsets, horizontal),
  )
  const intrinsicMain = hasFitSnapPoint && hasMainAxisInsets

  const seededClipSize = enabled && !hasFitSnapPoint
    ? resolveSeededClipSize({
      horizontal,
      resolvedSide,
      enableRTL,
      viewportSpan: horizontal ? viewportWidth : viewportHeight,
      maxSnapSize,
      initialBottomInset,
      insets: viewportInsets,
    })
    : null
  let clipMainDimension: string
  if (intrinsicMain) {
    if (horizontal) {
      clipMainDimension = viewportWidth ? `${viewportWidth}px` : '100vw'
    } else {
      clipMainDimension = viewportHeight ? `${viewportHeight}px` : '100vh'
    }
  } else {
    clipMainDimension = seededClipSize === null ? '100%' : `${seededClipSize}px`
  }
  const hasContext = Boolean(context)
  const fitMaxSize = context?.fitMaxSize
  const clipStyleKey = `${String(hasMainAxisInsets)}|${String(intrinsicMain)}|${
    String(horizontal)
  }|${clipMainDimension}`
  const bodyStyleKey = `${String(intrinsicMain)}|${String(hasFitSnapPoint)}|${
    String(horizontal)
  }`
  const slotStyleKey = `${String(hasContext)}|${String(intrinsicMain)}|${
    String(hasFitSnapPoint)
  }|${String(horizontal)}`
  const bodyInlineStyleKey = serializeStyleKey(
    style,
  )

  const setBodySlotElementMT = useMemo(
    () => (element: MainThread.Element | null) => {
      'main thread'
      setBodySlotMTRef(element, element ? slotStyleKey : undefined)
    },
    [setBodySlotMTRef, slotStyleKey],
  )

  const setBodyClipElementMT = useMemo(
    () => (element: MainThread.Element | null) => {
      'main thread'
      setBodyClipMTRef(
        element,
        intrinsicMain ? null : seededClipSize,
        element ? clipStyleKey : undefined,
      )
    },
    [setBodyClipMTRef, intrinsicMain, seededClipSize, clipStyleKey],
  )

  const setBodyElementMT = useMemo(
    () => (element: MainThread.Element | null) => {
      'main thread'
      elementMTRef.current = element
      setBodyMTRef(
        element,
        enabled ? { top, right, bottom, left, start, end } : undefined,
        element ? bodyStyleKey : undefined,
      )
    },
    [
      elementMTRef,
      setBodyMTRef,
      enabled,
      top,
      right,
      bottom,
      left,
      start,
      end,
      bodyStyleKey,
    ],
  )

  const onLayoutMT = useMemo(
    () => (event: MainThread.LayoutChangeEvent) => {
      'main thread'
      const rect = event.detail ?? event.params
      if (rect?.width >= 0 && rect.height >= 0) measureBodyMT(rect)
    },
    [measureBodyMT],
  )

  const onIntrinsicLayoutMT = useMemo(
    () => (event: MainThread.LayoutChangeEvent) => {
      'main thread'
      const rect = event.detail ?? event.params
      if (rect?.width >= 0 && rect.height >= 0) measureIntrinsicBodyMT(rect)
    },
    [measureIntrinsicBodyMT],
  )

  const insetsSyncKey = `${String(enabled)}|${top ?? ''}|${right ?? ''}|${
    bottom ?? ''
  }|${left ?? ''}|${start ?? ''}|${end ?? ''}`
  const lastInsetsSyncKeyRef = useRef(insetsSyncKey)

  useEffect(() => {
    if (lastInsetsSyncKeyRef.current === insetsSyncKey) {
      return
    }
    lastInsetsSyncKeyRef.current = insetsSyncKey
    if (!context) return
    runOnMainThread(() => {
      'main thread'
      if (elementMTRef.current) {
        setBodyMTRef(
          elementMTRef.current,
          enabled ? { top, right, bottom, left, start, end } : undefined,
        )
      }
    })()
  }, [
    context,
    enabled,
    insetsSyncKey,
    setBodyMTRef,
    top,
    right,
    bottom,
    left,
    start,
    end,
    elementMTRef,
  ])

  const flexDirection = horizontal
    ? ('row' as const)
    : ('column' as const)

  const slotStyle = useMemo<SheetBodyProps['style']>(() => {
    if (!hasContext) return undefined
    if (intrinsicMain) {
      return horizontal
        ? { position: 'relative', width: 0, height: '100%', flexShrink: 0 }
        : { position: 'relative', height: 0, flexShrink: 0 }
    }
    if (hasFitSnapPoint) {
      return {
        position: 'relative',
        display: 'flex',
        flexDirection,
        ...(horizontal ? { height: '100%' } : { width: '100%' }),
        flexShrink: 0,
      }
    }
    return {
      position: 'relative',
      width: '100%',
      height: '100%',
      flexGrow: 1,
      flexShrink: 1,
      minWidth: 0,
      minHeight: 0,
    }
  }, [hasContext, intrinsicMain, hasFitSnapPoint, horizontal, flexDirection])

  const clipStyle = useMemo<SheetBodyProps['style']>(() => {
    if (!hasContext) return undefined
    if (!hasFitSnapPoint || intrinsicMain) {
      return {
        position: 'absolute',
        top: 0,
        left: 0,
        ...(horizontal
          ? { bottom: 0, width: clipMainDimension }
          : { right: 0, height: clipMainDimension }),
        overflow: hasMainAxisInsets ? 'hidden' : 'visible',
        pointerEvents: 'none',
      }
    }
    return {
      display: 'flex',
      flexDirection,
      ...(horizontal ? { height: '100%' } : { width: '100%' }),
      flexShrink: 0,
    }
  }, [
    hasContext,
    intrinsicMain,
    hasMainAxisInsets,
    horizontal,
    clipMainDimension,
    hasFitSnapPoint,
    flexDirection,
  ])

  const moverStyle = useMemo<SheetBodyProps['style']>(() => {
    if (!hasContext) return undefined
    if (intrinsicMain) {
      return {
        pointerEvents: 'auto',
        position: 'absolute',
        top: 0,
        left: 0,
        ...(horizontal ? { bottom: 0 } : { right: 0 }),
        display: 'flex',
        flexDirection,
        flexShrink: 0,
      }
    }
    if (hasFitSnapPoint) {
      return {
        pointerEvents: 'auto',
        display: 'flex',
        flexDirection,
        boxSizing: 'border-box',
        ...(horizontal ? { height: '100%' } : { width: '100%' }),
        flexShrink: 0,
      }
    }
    return {
      pointerEvents: 'auto',
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      display: 'flex',
      flexDirection,
    }
  }, [hasContext, intrinsicMain, horizontal, hasFitSnapPoint, flexDirection])

  const hasFitMaxSize = fitMaxSize !== undefined
  const innerBodyStyle = useMemo<SheetBodyProps['style']>(() => {
    if (!hasContext) {
      return style ? { ...style } : {}
    }
    if (hasFitSnapPoint) {
      const constrainMax = maxSnapSize === 0 && hasFitMaxSize
      return horizontal
        ? {
          flexShrink: constrainMax ? 1 : 0,
          ...(constrainMax ? { minWidth: 0 } : {}),
          height: '100%',
          ...style,
        }
        : {
          flexShrink: constrainMax ? 1 : 0,
          ...(constrainMax ? { minHeight: 0 } : {}),
          width: '100%',
          ...style,
        }
    }
    return horizontal
      ? { flexGrow: 1, flexShrink: 1, minWidth: 0, height: '100%', ...style }
      : { flexGrow: 1, flexShrink: 1, minHeight: 0, width: '100%', ...style }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Preserve inline style object identity when primitive values match.
  }, [
    hasContext,
    hasFitSnapPoint,
    maxSnapSize,
    hasFitMaxSize,
    horizontal,
    bodyInlineStyleKey,
  ])

  return (
    <view
      style={slotStyle}
      main-thread:ref={context ? setBodySlotElementMT : undefined}
      implicit-animation='false'
      main-thread:bindlayoutchange={context ? onLayoutMT : undefined}
      event-through={false}
    >
      <view
        style={clipStyle}
        main-thread:ref={context ? setBodyClipElementMT : undefined}
        flatten={false}
        implicit-animation='false'
        event-through={true}
      >
        <view
          style={moverStyle}
          main-thread:ref={context ? setBodyElementMT : undefined}
          implicit-animation='false'
          main-thread:bindlayoutchange={context && intrinsicMain
            ? onIntrinsicLayoutMT
            : undefined}
          event-through={false}
        >
          <view
            {...bodyViewProps}
            className={className}
            style={innerBodyStyle}
          >
            {children}
          </view>
        </view>
      </view>
    </view>
  )
}
