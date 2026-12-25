// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import type { MainThread } from '@lynx-js/types'

export type NativeNodeKey = WeakSet<object> | number | string

export interface MainThreadStyleSyncState {
  nodeKey: NativeNodeKey | null
  styleKey: string | undefined
}

export interface MainThreadStyleSyncResult {
  isNewNode: boolean
  isFirstAttach: boolean
  styleResetByReact: boolean
}

/**
 * Serialize primitive inline style entries into a stable cache key so callers
 * can preserve memoized `style` object identities and detect genuine BTS style
 * updates in `main-thread:ref`.
 */
export function serializeStyleKey(
  styleObj: Record<string, unknown> | undefined,
): string {
  if (!styleObj) return ''
  let out = ''
  for (const key of Object.keys(styleObj)) {
    const val = styleObj[key]
    if (
      typeof val === 'string'
      || typeof val === 'number'
      || typeof val === 'boolean'
    ) {
      out += `${key}:${val};`
    }
  }
  return out
}

function isPositiveInset(value: number | undefined): boolean {
  return value !== undefined && Number.isFinite(value) && value > 0
}

export function hasMainAxisInsets(
  insets:
    | {
      top?: number
      right?: number
      bottom?: number
      left?: number
      start?: number
      end?: number
    }
    | undefined,
  horizontal: boolean,
): boolean {
  if (!insets) return false
  return horizontal
    ? isPositiveInset(insets.left)
      || isPositiveInset(insets.right)
      || isPositiveInset(insets.start)
      || isPositiveInset(insets.end)
    : isPositiveInset(insets.top) || isPositiveInset(insets.bottom)
}

// Ref rebinding briefly passes null. Remember only the last node, weakly,
// so a detached subtree can be collected even if its handlers capture the ref.
export function getNativeNodeKeyMT(
  element: MainThread.Element,
  previous: NativeNodeKey | null,
): NativeNodeKey {
  'main thread'
  const node = (element as { element?: object | number | string }).element
    ?? element
  if (typeof node === 'number' || typeof node === 'string') return node
  if (previous instanceof WeakSet && previous.has(node)) return previous
  const key = new WeakSet<object>()
  key.add(node)
  return key
}

/**
 * Track native element identity and React-rendered inline style key across
 * renders so MTS callbacks know when React re-applied styles on the same node.
 */
export function syncMainThreadStyleKeyMT(
  state: MainThreadStyleSyncState,
  element: MainThread.Element,
  renderedStyleKey?: string,
  alwaysResetSameNode = false,
): MainThreadStyleSyncResult {
  'main thread'
  const nodeKey = getNativeNodeKeyMT(element, state.nodeKey)
  const isNewNode = nodeKey !== state.nodeKey
  const isFirstAttach = state.nodeKey === null
  const styleResetByReact = !isNewNode
    && (alwaysResetSameNode
      || (renderedStyleKey !== undefined
        && state.styleKey !== undefined
        && renderedStyleKey !== state.styleKey))
  state.nodeKey = nodeKey
  if (renderedStyleKey !== undefined) {
    state.styleKey = renderedStyleKey
  }
  return {
    isNewNode,
    isFirstAttach,
    styleResetByReact,
  }
}
