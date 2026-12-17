// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { detail, listen } from './elements.js'

function point(event) {
  const touch = event.touches?.[0] ?? event.changedTouches?.[0] ?? detail(event)
  const x = touch.pageX ?? touch.clientX ?? touch.x
  const y = touch.pageY ?? touch.clientY ?? touch.y
  if (Number.isFinite(x) && Number.isFinite(y)) return { x, y }
}

// Always derive displacement from the original touch, including after direction changes.
export function pan(node, { start, move, end, cancel }) {
  let origin
  let last
  const off = [
    listen(node, 'touchstart', event => {
      origin = point(event)
      if (!origin) return
      last = { dx: 0, dy: 0, ...origin }
      start?.(origin)
    }),
    listen(node, 'touchmove', event => {
      const current = point(event)
      if (!origin || !current) return
      last = { ...current, dx: current.x - origin.x, dy: current.y - origin.y }
      move?.(last)
    }),
    listen(node, 'touchend', event => {
      if (!origin) return
      const current = point(event)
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
    listen(node, 'touchcancel', () => {
      if (!origin) return
      origin = null
      cancel?.()
    }),
  ]
  return () => off.forEach(stop => stop())
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}
