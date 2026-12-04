// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import type { SheetScrollHandoff } from '../types'

export type NormalizedSheetScrollHandoff =
  | 'always'
  | 'expand-only'
  | 'edge-collapse'
  | 'none'

/** Normalize public `scrollHandoff` values on BTS during hook setup. */
export function normalizeSheetScrollHandoff(
  scrollHandoff: SheetScrollHandoff = true,
): NormalizedSheetScrollHandoff {
  if (scrollHandoff === true) return 'always'
  if (scrollHandoff === false) return 'none'
  return scrollHandoff
}

export interface ResolveNestedScrollOwnerOptions {
  /** Positive expands the Sheet; negative collapses it, independent of side. */
  delta: number
  /** Visible Sheet size in pixels. */
  position: number
  /** The maximum visible Sheet size. */
  maximumPosition: number
  /** Whether the current touch is already dragging the Sheet. */
  sheetDragging?: boolean
  /** Floor below which an active mid-air drag must not collapse when scroll collapse is blocked. */
  sheetDragFloor?: number
  /**
   * Whether collapsing moves content toward its scroll end (`top` / `left`)
   * rather than its scroll start (`bottom` / `right`).
   */
  collapseAtEnd?: boolean
  /** Whether the scrolling content is synchronously known to be at its start. */
  contentAtStart?: boolean
  /** Whether the scrolling content is synchronously known to be at its end. */
  contentAtEnd?: boolean
  /** Whether scrolling content was observed away from the collapse boundary during this touch. */
  scrolledFromCollapseEdge?: boolean
  /** Normalized nested-scroll handoff policy. */
  scrollHandoff?: NormalizedSheetScrollHandoff
}

/**
 * Resolve nested-scroll gesture ownership between Sheet and scrollable content.
 * Defaults to symmetric continuous handoff (`'always'`); `'expand-only'` keeps
 * collapsing drags inside content, `'edge-collapse'` blocks mid-swipe collapse
 * after leaving the collapse boundary, and `'none'` disables all scroll handoff.
 * @internal
 */
export function resolveNestedScrollOwner({
  delta,
  position,
  maximumPosition,
  sheetDragging,
  sheetDragFloor,
  collapseAtEnd = false,
  contentAtStart,
  contentAtEnd,
  scrolledFromCollapseEdge,
  scrollHandoff = 'always',
}: ResolveNestedScrollOwnerOptions): 'sheet' | 'content' {
  'main thread'
  if (delta === 0) return 'content'
  // Only the touch that owns the stretch needs to unwind it.
  if (sheetDragging && position > maximumPosition) return 'sheet'
  if (scrollHandoff === 'none') return 'content'
  if (delta > 0) {
    if (position < maximumPosition) return 'sheet'
    return contentAtStart === true && contentAtEnd === true
      ? 'sheet'
      : 'content'
  }
  // Preserve smooth pull-back above the touch's start floor during an uncommitted expand
  // when collapse handoff is disabled for this touch.
  if (
    sheetDragging
    && sheetDragFloor !== undefined
    && position > sheetDragFloor
    && (scrollHandoff === 'expand-only'
      || (scrollHandoff === 'edge-collapse' && scrolledFromCollapseEdge))
  ) {
    return 'sheet'
  }
  if (scrollHandoff === 'expand-only') return 'content'
  if (scrollHandoff === 'edge-collapse' && scrolledFromCollapseEdge) {
    return 'content'
  }
  if (contentAtStart === true && contentAtEnd === true) return 'sheet'
  return (collapseAtEnd ? contentAtEnd === true : contentAtStart === true)
    ? 'sheet'
    : 'content'
}
