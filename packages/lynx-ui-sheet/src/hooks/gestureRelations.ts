// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

/**
 * Minimal structural shape of a gesture object for relation setup.
 * Avoids importing the full gesture-runtime types (which pull in Lynx runtime).
 */
export interface GestureRelations<TGesture = unknown> {
  simultaneousWith: TGesture[]
  externalSimultaneous: (gesture: TGesture) => unknown
  waitFor: TGesture[]
  continueWith: TGesture[]
  externalWaitFor: (gesture: TGesture) => unknown
  externalContinueWith: (gesture: TGesture) => unknown
}

/** Native IDs survive the gesture-runtime's render-time object clones. */
function sameGesture(a: unknown, b: unknown): boolean {
  if (a === b) return true
  const first = a as { id?: number }
  const second = b as { id?: number }
  return first?.id !== undefined && first.id === second?.id
}

function collectDesiredGestures<T>(entries?: T[]): T[] {
  const desired: T[] = []
  for (const entry of entries ?? []) {
    const kind = entry as { toGestureArray?: () => T[] }
    for (const item of kind?.toGestureArray?.() ?? [entry]) {
      if (!desired.some(other => sameGesture(other, item))) {
        desired.push(item)
      }
    }
  }
  return desired
}

function relationsMatch<T>(existing: T[], desired: T[]): boolean {
  return existing.length === desired.length
    && existing.every((entry, index) => sameGesture(entry, desired[index]))
}

function syncRelation<T>(
  existing: T[],
  entries: T[] | undefined,
  append: (gesture: T) => unknown,
): boolean {
  const desired = collectDesiredGestures(entries)
  if (relationsMatch(existing, desired)) return false
  existing.splice(0)
  for (const item of desired) {
    append(item)
  }
  return true
}

/** Replace the owned relations, including removal of obsolete prop values. */
export function reconcileSheetGestureRelations<T>(
  gesture: GestureRelations<T>,
  relations?: { waitFor?: T[], continueWith?: T[], simultaneousWith?: T[] },
): boolean {
  const waitChanged = syncRelation(
    gesture.waitFor,
    relations?.waitFor,
    gesture.externalWaitFor,
  )
  const continueChanged = syncRelation(
    gesture.continueWith,
    relations?.continueWith,
    gesture.externalContinueWith,
  )
  const simultaneousChanged = syncRelation(
    gesture.simultaneousWith,
    relations?.simultaneousWith,
    gesture.externalSimultaneous,
  )
  return waitChanged || continueChanged || simultaneousChanged
}

/**
 * Keep both recognizers observing the touch. Consumption selects the owner;
 * failing either recognizer would stop live boundary observations and depend
 * on platform-specific continuation ordering.
 */
export function setupSheetScrollGestureRelations<TGesture>(
  nativeGesture: GestureRelations<TGesture>,
  sheetGesture?: TGesture,
): boolean {
  return reconcileSheetGestureRelations(
    nativeGesture,
    sheetGesture === undefined
      ? undefined
      : { simultaneousWith: [sheetGesture] },
  )
}

export interface ScrollBoundaryInfo {
  scrollX?: number
  scrollY?: number
  scrollWidth?: number
  scrollHeight?: number
  clientWidth?: number
  clientHeight?: number
}

/**
 * Parse a getScrollInfo result into an atStart boolean for the given side.
 * Returns undefined when scroll offset fields are absent.
 */
export function parseScrollInfoAtStart(
  resolvedSide: 'top' | 'bottom' | 'left' | 'right',
  info: ScrollBoundaryInfo,
): boolean | undefined {
  'main thread'
  const isHorizontal = resolvedSide === 'left' || resolvedSide === 'right'
  const offset = isHorizontal ? info.scrollX : info.scrollY
  if (offset === undefined) return undefined
  return offset <= 0
}

/**
 * Parse a getScrollInfo result into an atEnd boolean when explicit content and
 * viewport dimensions are present. Never infer from `scrollRange`, whose
 * meaning varies across native Lynx implementations.
 */
export function parseScrollInfoAtEnd(
  resolvedSide: 'top' | 'bottom' | 'left' | 'right',
  info: ScrollBoundaryInfo,
): boolean | undefined {
  'main thread'
  const isHorizontal = resolvedSide === 'left' || resolvedSide === 'right'
  const offset = isHorizontal ? info.scrollX : info.scrollY
  const scrollSize = isHorizontal ? info.scrollWidth : info.scrollHeight
  const clientSize = isHorizontal ? info.clientWidth : info.clientHeight
  if (
    offset === undefined
    || scrollSize === undefined
    || clientSize === undefined
    || clientSize <= 0
  ) {
    return undefined
  }
  return offset + clientSize >= scrollSize - 0.5
}
