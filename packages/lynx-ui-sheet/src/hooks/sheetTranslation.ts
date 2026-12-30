// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { spring } from '@lynx-js/motion/mini'

import type { SheetTransition } from '../types'

export const DRAG_DURATION_MS = 50

export interface SheetDragSegment {
  from: number
  to: number
  startedAt: number
  firstControl: number
}

/** Match the previous cubic's velocity where UIKit replaces it, and arrive at rest. */
export function retargetSheetDrag(
  previous: SheetDragSegment,
  to: number,
  now: number,
): SheetDragSegment {
  'main thread'
  const t = Math.max(
    0,
    Math.min(1, (now - previous.startedAt) / DRAG_DURATION_MS),
  )
  const remaining = 1 - t
  const travel = previous.to - previous.from
  // With time controls 1/3 and 2/3, the Bézier parameter is elapsed normalized time.
  const progress = 3 * remaining * remaining * t * previous.firstControl
    + t * t * (3 - 2 * t)
  const from = previous.from + travel * progress
  const slope = travel * remaining
    * (3 * previous.firstControl * (1 - 3 * t) + 6 * t)
  // UIKit accepts unit control points. Keep reversals and holds within the finger target.
  const firstControl = from === to
    ? 0
    : Math.max(0, Math.min(1, slope / (3 * (to - from))))
  return { from, to, startedAt: now, firstControl }
}

/** UIKit interpolates between these positions while Motion drives Sheet callbacks and layout. */
export function getSheetTranslationFrames(
  from: number,
  to: number,
  velocity: number,
  config: SheetTransition,
) {
  'main thread'
  if (config.type === 'tween') {
    const duration = config.duration ?? 400
    if (!Number.isFinite(duration) || duration <= 0) return null
    if (!config.ease) return { values: [from, to], duration }
    const intervals = Math.min(80, Math.max(1, Math.ceil(duration / 40)))
    const values = [from]
    for (let i = 1; i < intervals; i++) {
      values.push(from + (to - from) * config.ease(i / intervals))
    }
    values.push(to)
    return { values, duration }
  }
  const generator = spring({
    keyframes: [from, to],
    velocity,
    stiffness: config.stiffness ?? 200,
    damping: config.damping ?? 60,
    mass: config.mass ?? 1,
  })
  const values = [from]
  // Unbounded springs keep the normal Motion renderer.
  for (let i = 1; i <= 80; i++) {
    const duration = i * 40
    const sample = generator.next(duration)
    values.push(sample.done ? to : sample.value)
    if (sample.done) return { values, duration }
  }
  return null
}
