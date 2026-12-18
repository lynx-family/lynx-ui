// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { motion, spring } from '../motion.js'
import { useEffect, useMemo } from './jsx.js'

export function useMotionValueRef(initial) {
  const ref = useMemo(() => {
    let playing = false
    let target
    const listeners = new Set()
    const ctl = motion([initial], ([value]) => {
      if (value === target) playing = false
      listeners.forEach(fn => fn(value))
    })
    return {
      current: {
        listeners,
        get: () => ctl.read()[0],
        stop: () => {
          playing = false
          ctl.stop()
        },
        isAnimating: () => playing,
        jump: v => {
          playing = false
          ctl.set([v])
        },
        animate(v, options = {}) {
          playing = true
          target = v
          const duration = options.duration ?? 420
          ctl.set([v], duration, t => spring(t * duration / 1000, options))
        },
      },
    }
  }, [])
  useEffect(() => () => ref.current.stop(), [ref])
  return ref
}
export function useMotionValueRefEvent(ref, event, callback) {
  ref.current.listeners.clear()
  ref.current.listeners.add(callback)
}
export function animate(value, next, options) {
  value.animate(next, options)
}
