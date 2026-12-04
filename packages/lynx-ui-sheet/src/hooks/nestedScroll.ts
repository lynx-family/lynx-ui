// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

export interface ResolveNestedScrollOwnerOptions {
  /** Positive expands the Sheet; negative collapses it, independent of side. */
  delta: number
  /** Visible Sheet size in pixels. */
  position: number
  /** The maximum visible Sheet size. */
  maximumPosition: number
  /** Whether the current touch is already dragging the Sheet. */
  sheetDragging?: boolean
  /**
   * Whether collapsing moves content toward its scroll end (`top` / `left`)
   * rather than its scroll start (`bottom` / `right`).
   */
  collapseAtEnd?: boolean
  /** Whether the scrolling content is synchronously known to be at its start. */
  contentAtStart?: boolean
  /** Whether the scrolling content is synchronously known to be at its end. */
  contentAtEnd?: boolean
}

/**
 * Resolve the fixed, natural nested-scroll policy:
 * expanding drags move the Sheet to its maximum position before content scrolls;
 * collapsing drags remain in content until it reaches the collapse boundary
 * (`start` for `bottom` / `right`, `end` for `top` / `left`).
 * @internal
 */
export function resolveNestedScrollOwner({
  delta,
  position,
  maximumPosition,
  sheetDragging,
  collapseAtEnd = false,
  contentAtStart,
  contentAtEnd,
}: ResolveNestedScrollOwnerOptions): 'sheet' | 'content' {
  'main thread'
  if (delta === 0) return 'content'
  // Only the touch that owns the stretch needs to unwind it.
  if (sheetDragging && position > maximumPosition) return 'sheet'
  if (contentAtStart === true && contentAtEnd === true) return 'sheet'
  if (delta > 0) return position < maximumPosition ? 'sheet' : 'content'
  if (delta < 0) {
    return (collapseAtEnd ? contentAtEnd === true : contentAtStart === true)
      ? 'sheet'
      : 'content'
  }
  return 'content'
}
