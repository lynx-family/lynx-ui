// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { attributes, flush, styled, view } from '../shared/elements.js'
import { clamp, pan } from '../shared/pan.js'

export function createDraggable(
  {
    className,
    content,
    handle,
    resetOnEnd = false,
    disabled,
    bounds = {},
    onDragStart,
    onDrag,
    onDragEnd,
  },
) {
  const element = attributes(view(className, content), { flatten: false })
  let origin
  let current = { x: 0, y: 0 }
  function paint(point) {
    current = point
    styled(element, 'transform:translate(' + point.x + 'px,' + point.y + 'px)')
    flush()
  }
  function position({ dx, dy }) {
    const x = clamp(
      origin.x + dx,
      bounds.left ?? -Infinity,
      bounds.right ?? Infinity,
    )
    const y = clamp(
      origin.y + dy,
      bounds.top ?? -Infinity,
      bounds.bottom ?? Infinity,
    )
    return { x, y }
  }
  const destroy = disabled ? () => {} : pan(handle ?? element, {
    start() {
      origin = current
      onDragStart?.({ ...origin })
    },
    move(point) {
      if (!origin) return
      paint(position(point))
      onDrag?.({ ...current })
    },
    cancel() {
      if (origin) paint(origin)
      origin = undefined
    },
    end(point) {
      if (!origin) return
      const result = position(point)
      origin = undefined
      if (resetOnEnd) paint({ x: 0, y: 0 })
      else if (current.x !== result.x || current.y !== result.y) paint(result)
      onDragEnd?.({ ...result })
    },
  })
  return {
    element,
    destroy,
    getPosition: () => ({ ...current }),
    reset() {
      origin = undefined
      paint({ x: 0, y: 0 })
    },
  }
}
