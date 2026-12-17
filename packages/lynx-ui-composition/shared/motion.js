// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { flush } from './elements.js'

// Unit step response for the indicator and sheet spring in lynx-ui
// (stiffness 300, damping 30, mass 1).
export function spring(t) {
  const angle = Math.sqrt(75) * t
  return 1 - Math.exp(-15 * t)
      * (Math.cos(angle) + Math.sqrt(3) * Math.sin(angle))
}

// A new target starts from the last painted value, including on gesture takeover.
export function motion(initial, paint) {
  let current = initial
  let frame
  function stop() {
    if (frame !== undefined) cancelAnimationFrame(frame)
    frame = undefined
  }
  function set(next, duration = 0, ease = t => t) {
    stop()
    if (!duration) {
      current = next
      paint(current)
      return
    }
    const start = current
    const time = Date.now()
    function update() {
      const elapsed = Date.now() - time
      const done = elapsed >= duration
      const amount = done ? 1 : ease(elapsed / duration)
      current = next.map((value, i) => start[i] + (value - start[i]) * amount)
      paint(current)
      flush()
      frame = done ? undefined : requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
  }
  return { set, stop, read: () => current }
}

// The first callback can run in the layout commit that requested it. Waiting
// for the next one gives the native layer a paint at its starting position.
export function afterPaint(commit) {
  let frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(commit)
  })
  return () => cancelAnimationFrame(frame)
}
