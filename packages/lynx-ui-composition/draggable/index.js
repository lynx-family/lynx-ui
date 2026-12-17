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
  let origin = { x: 0, y: 0 }
  let current = origin
  function paint(point, animate) {
    current = point
    styled(
      element,
      'transform:translate(' + point.x + 'px,' + point.y
        + 'px);transition:transform ' + (animate ? 180 : 0) + 'ms ease-out',
    )
    flush()
  }
  const destroy = disabled ? () => {} : pan(handle ?? element, {
    start() {
      origin = current
      onDragStart?.(origin)
    },
    move({ dx, dy }) {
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
      paint({ x, y }, false)
      onDrag?.(current)
    },
    cancel() {
      paint(origin, true)
    },
    end() {
      const result = current
      if (resetOnEnd) paint({ x: 0, y: 0 }, true)
      onDragEnd?.(result)
    },
  })
  return {
    element,
    destroy,
    getPosition: () => ({ ...current }),
    reset: () => paint({ x: 0, y: 0 }, true),
  }
}
