// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  append,
  detail,
  flush,
  listen,
  styled,
  view,
} from '../shared/elements.js'
import { pan } from '../shared/pan.js'

// Keep the original child order while dragging so the handle retains touch ownership.
export function createSortable(
  { className, data, renderItem, itemHeight, onSortEnd, onDragChange },
) {
  const element = view(className)
  const rows = data.map((item, index) => ({
    item,
    index,
    height: itemHeight ?? 0,
    distance: 0,
    active: false,
    ...renderItem(item, index),
  }))
  let order = rows
  let dragging
  // Layout events describe the original, untransformed rows. Keep gaps at
  // their original slots while the rows (and their heights) change order.
  function gap(i) {
    const before = rows[i - 1]
    const after = rows[i]
    if (before?.top == null || after?.top == null) return 0
    return Math.max(0, after.top - before.top - before.height)
  }
  function positions(items) {
    let y = 0
    return items.map((row, i) => {
      y += gap(i)
      const top = y
      y += row.height
      return top
    })
  }
  function moveRow(row, distance, active) {
    if (row.distance === distance && row.active === active) return
    row.distance = distance
    row.active = active
    styled(
      row.element,
      'z-index:' + (active ? 1 : 0) + ';transform:translateY(' + distance
        + 'px);transition:transform ' + (dragging ? 0 : 160) + 'ms ease-out',
    )
  }
  function paint(next) {
    const original = positions(rows)
    const target = positions(next)
    next.forEach((row, i) => {
      moveRow(row, target[i] - original[row.index], false)
    })
    flush()
  }
  const off = []
  for (const row of rows) {
    append(element, row.element)
    off.push(listen(row.element, 'layoutchange', event => {
      const { height, top } = detail(event)
      if (!(height > 0) || (row.height === height && row.top === top)) return
      row.height = height
      row.top = top
      if (!dragging && order !== rows) paint(order)
    }))
    if (row.disabled) continue
    let from
    let start
    let previous
    let original
    off.push(pan(row.handle ?? row.element, {
      start() {
        if (dragging) return
        dragging = row
        onDragChange?.(true)
        from = order.indexOf(row)
        previous = positions(order)
        original = positions(rows)
        start = previous[from] - original[row.index]
      },
      move({ dy }) {
        if (dragging !== row) return
        // Keep the touched row under the finger. Its neighbors slide into
        // the vacated space continuously, even before the drop slot changes.
        moveRow(row, start + dy, true)
        for (let i = 0; i < order.length; i++) {
          const other = order[i]
          if (i === from || other.disabled) continue
          const base = previous[i] - original[other.index]
          const sign = i > from ? 1 : -1
          const distance = sign > 0
            ? previous[i] - previous[from] - row.height
            : previous[from] - previous[i] - other.height
          const shift = Math.min(row.height, Math.max(0, sign * dy - distance))
          moveRow(other, base - sign * shift, false)
        }
        flush()
      },
      cancel() {
        if (dragging !== row) return
        dragging = undefined
        onDragChange?.(false)
        paint(order)
      },
      end({ dy }) {
        if (dragging !== row) return
        dragging = undefined
        onDragChange?.(false)
        // Cross the midpoint of each neighbor in the direction of travel.
        const direction = dy < 0 ? -1 : 1
        let to = from
        let remaining = Math.abs(dy)
        while (order[to + direction]) {
          const neighbor = order[to + direction]
          const step = neighbor.height + gap(Math.max(to, to + direction))
          if (!step || remaining < step / 2) break
          remaining -= step
          to += direction
        }
        // Disabled entries occupy fixed slots even when crossed by another row.
        const movable = order.filter(entry => !entry.disabled)
        const target = order.slice(0, to).filter(entry =>
          !entry.disabled
        ).length
        movable.splice(movable.indexOf(row), 1)
        movable.splice(target, 0, row)
        let slot = 0
        order = order.map(entry => entry.disabled ? entry : movable[slot++])
        paint(order)
        onSortEnd?.(order.map(entry => entry.item))
      },
    }))
  }
  return {
    element,
    getItems: () => order.map(row => row.item),
    destroy: () => off.forEach(stop => stop()),
  }
}
