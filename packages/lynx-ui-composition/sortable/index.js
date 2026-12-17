// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { append, flush, styled, view } from '../shared/elements.js'
import { clamp, pan } from '../shared/pan.js'

// Keep the original child order while dragging so the handle retains touch ownership.
export function createSortable(
  { className, data, renderItem, itemHeight, onSortEnd },
) {
  const element = view(className)
  const rows = data.map((item, index) => ({
    item,
    index,
    ...renderItem(item, index),
  }))
  let order = rows.slice()
  function paint(next, dragged, dy) {
    next.forEach((row, i) => {
      const active = row === dragged
      const distance = active ? dy : (i - row.index) * itemHeight
      styled(
        row.element,
        'z-index:' + (active ? 1 : 0) + ';transform:translateY(' + distance
          + 'px);transition:transform ' + (active ? 0 : 160) + 'ms ease-out',
      )
    })
    flush()
  }
  const off = rows.map(row => {
    append(element, row.element)
    if (row.disabled) return () => {}
    let next
    return pan(row.handle ?? row.element, {
      start() {
        next = order
      },
      move({ dy }) {
        const from = order.indexOf(row)
        const to = clamp(from + Math.round(dy / itemHeight), 0, rows.length - 1)
        // Disabled entries occupy fixed slots even when crossed by another row.
        const movable = order.filter(entry => !entry.disabled)
        const target = order.slice(0, to).filter(entry =>
          !entry.disabled
        ).length
        movable.splice(movable.indexOf(row), 1)
        movable.splice(target, 0, row)
        let slot = 0
        next = order.map(entry => entry.disabled ? entry : movable[slot++])
        paint(next, row, (from - row.index) * itemHeight + dy)
      },
      cancel() {
        paint(order)
      },
      end() {
        order = next
        paint(order)
        onSortEnd?.(order.map(entry => entry.item))
      },
    })
  })
  return {
    element,
    getItems: () => order.map(row => row.item),
    destroy: () => off.forEach(stop => stop()),
  }
}
