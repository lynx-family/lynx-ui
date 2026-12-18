// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { flush } from './elements.js'

// Unit step response for springs below, at, or above critical damping.
export function spring(t, { stiffness = 300, damping = 30, mass = 1 } = {}) {
  const decay = damping / (2 * mass)
  const delta = stiffness / mass - decay * decay
  if (Math.abs(delta) < 1e-6) return 1 - Math.exp(-decay * t) * (1 + decay * t)
  const w = Math.sqrt(Math.abs(delta))
  if (delta < 0) {
    return 1
      - ((decay + w) * Math.exp((w - decay) * t)
          - (decay - w) * Math.exp((-w - decay) * t)) / (2 * w)
  }
  return 1
    - Math.exp(-decay * t) * (Math.cos(w * t) + decay / w * Math.sin(w * t))
}

// A new target starts from the last painted value, including on gesture takeover.
export function motion(initial, paint) {
  let current = initial
  let frame
  function stop() {
    if (frame !== undefined) cancelAnimationFrame(frame)
    frame = undefined
  }
  function set(next, duration = 0, ease = t => t, complete = undefined) {
    stop()
    if (!duration) {
      current = next
      paint(current)
      complete?.()
      return
    }
    const start = current
    const time = Date.now()
    function update() {
      const elapsed = Date.now() - time
      const done = elapsed >= duration
      const amount = done ? 1 : ease(elapsed / duration)
      current = next.map((value, i) => start[i] + (value - start[i]) * amount)
      frame = done ? undefined : requestAnimationFrame(update)
      paint(current)
      flush()
      if (done) complete?.()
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
