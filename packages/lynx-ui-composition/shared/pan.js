// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { detail, listen } from './elements.js'

function point(touch) {
  if (!touch) return
  const x = touch.pageX ?? touch.clientX ?? touch.x
  const y = touch.pageY ?? touch.clientY ?? touch.y
  if (Number.isFinite(x) && Number.isFinite(y)) return { x, y }
}

// Always derive displacement from the original touch, including after direction changes.
export function pan(node, { start, move, end, cancel }) {
  let origin
  let last
  let identifier
  // Some Android hosts allocate a fresh identifier for every event,
  // even within one continuous single-finger drag.
  let multiple
  function matching(touches) {
    if (!multiple || identifier == null) return touches?.[0]
    return touches?.find(t => t.identifier === identifier)
  }
  function anotherFinger(event) {
    if (!multiple || identifier == null) return false
    if (event.changedTouches?.length) return !matching(event.changedTouches)
    return !!matching(event.touches)
  }
  const off = [
    listen(node, 'touchstart', event => {
      if (origin) {
        multiple = true
        return
      }
      multiple = event.touches?.length > 1
      const touch = event.changedTouches?.[0] ?? event.touches?.[0]
        ?? detail(event)
      origin = point(touch)
      identifier = touch.identifier
      if (!origin) return
      last = { dx: 0, dy: 0, ...origin }
      start?.(origin)
    }),
    listen(node, 'touchmove', event => {
      if (!origin) return
      if (event.touches?.length > 1) multiple = true
      const current = point(
        matching(event.touches) ?? matching(event.changedTouches)
          ?? (!multiple || identifier == null ? detail(event) : undefined),
      )
      if (!current) return
      last = { ...current, dx: current.x - origin.x, dy: current.y - origin.y }
      move?.(last)
    }),
    listen(node, 'touchend', event => {
      if (!origin || anotherFinger(event)) return
      const current = point(
        matching(event.changedTouches) ?? matching(event.touches)
          ?? detail(event),
      )
      if (current) {
        last = {
          ...current,
          dx: current.x - origin.x,
          dy: current.y - origin.y,
        }
      }
      origin = null
      end?.(last)
    }),
    listen(node, 'touchcancel', event => {
      if (!origin || anotherFinger(event)) return
      origin = null
      cancel?.()
    }),
  ]
  return () => off.forEach(stop => stop())
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}
