// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import type { ScrollEndEvent, ScrollEvent } from '@lynx-js/types'
import { clsx } from 'clsx'

import {
  SheetDragContext,
  useSheetContext,
  useSheetPositionerContext,
} from '../context'
import { useSheetScrollViewController } from '../hooks/useSheetScrollViewController'
import type { SheetScrollViewContentProps } from '../types'
import { getDefaultScreenSize, toPxJS } from '../utils'

const nativeSnap = { factor: 0 }
const nativeDrag = { dragHandlers: {} }

export function SheetScrollViewContent(props: SheetScrollViewContentProps) {
  const { children, header, className, style } = props
  const {
    snapPoints,
    initialSnap = 0,
    resolvedSide,
    screenHeight,
    claimedGestureAngles,
    dismissThreshold,
    dragDisabled,
    enableDragToClose,
    handleOnly,
    rubberBand,
  } = useSheetContext()
  const positioner = useSheetPositionerContext()
  const fallbackHeight = screenHeight ?? getDefaultScreenSize().height
  const viewportHeight = positioner?.height
    ?? Math.max(0, fallbackHeight - (positioner?.insetY ?? 0))

  if (resolvedSide !== 'bottom') {
    throw new Error('[SheetScrollViewContent] Only bottom sheets are supported')
  }
  if (
    dragDisabled || handleOnly || enableDragToClose === false
    || claimedGestureAngles
    || dismissThreshold !== undefined
    || (rubberBand !== undefined && rubberBand !== false)
  ) {
    throw new Error(
      '[SheetScrollViewContent] Gesture configuration is owned by the native scroll view',
    )
  }
  if (
    !snapPoints?.length || !Number.isInteger(initialSnap) || initialSnap < 0
    || initialSnap >= snapPoints.length
  ) {
    throw new Error(
      '[SheetScrollViewContent] Provide fixed snapPoints and a valid initialSnap on SheetRoot',
    )
  }
  const stops = snapPoints.map(point => toPxJS(point, viewportHeight))
  const invalid = stops.some((point, index) =>
    !Number.isFinite(point) || point <= (stops[index - 1] ?? 0) + 2
    || point > viewportHeight
  )
  if (invalid) {
    throw new Error(
      '[SheetScrollViewContent] Snap points must be ordered, more than 2 px apart, and within the viewport',
    )
  }
  const expanded = stops[stops.length - 1]
  const {
    scrollRef,
    setNativeViewMT,
    header: headerRef,
    onLayout,
    onSnapMT,
    onScrollMT,
    onScrollEndMT,
    onTouchStartMT,
    onTouchEndMT,
  } = useSheetScrollViewController(stops)

  return (
    <SheetDragContext.Provider value={nativeDrag}>
      <scroll-view
        ref={scrollRef}
        main-thread:ref={setNativeViewMT}
        style={{
          position: 'absolute',
          bottom: 0,
          width: '100%',
          height: `${expanded}px`,
          pointerEvents: 'none',
        }}
        scroll-orientation='vertical'
        bounces={false}
        scroll-bar-enable={false}
        item-snap={nativeSnap}
        main-thread:bindsnap={onSnapMT}
        main-thread:bindscroll={(event: ScrollEvent) => {
          'main thread'
          onScrollMT(event.detail.scrollTop)
        }}
        main-thread:bindscrollend={(event: ScrollEndEvent) => {
          'main thread'
          onScrollEndMT(event.detail.scrollTop)
        }}
        main-thread:bindtouchend={onTouchEndMT}
        main-thread:bindtouchcancel={onTouchEndMT}
      >
        {stops.map((stop, index) => (
          <view
            key={index}
            flatten={false}
            style={{ height: `${stop - (stops[index - 1] ?? 0)}px` }}
          />
        ))}
        <view
          bindlayoutchange={onLayout}
          className={clsx('lynx-ui-sheet__scroll-view-panel', className)}
          flatten={false}
          style={{
            ...style,
            minHeight: `${expanded}px`,
            pointerEvents: 'auto',
          }}
        >
          {header != null && (
            <view
              main-thread:ref={headerRef}
              main-thread:bindtouchstart={() => {
                'main thread'
                onTouchStartMT(false)
              }}
              flatten={false}
              style={{ position: 'relative', zIndex: 1 }}
            >
              {header}
            </view>
          )}
          <view
            flatten={false}
            main-thread:bindtouchstart={() => {
              'main thread'
              onTouchStartMT(true)
            }}
          >
            {children}
          </view>
        </view>
      </scroll-view>
    </SheetDragContext.Provider>
  )
}
