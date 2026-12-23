// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  append,
  detail,
  flush,
  listen,
  measure,
  view,
} from '../shared/elements.js'
import { clamp, pan } from '../shared/pan.js'

// Keep the original child order while dragging so the handle retains touch ownership.
export function createSortable(
  {
    className,
    data,
    renderItem,
    itemHeight,
    onSortEnd,
    onDragChange,
    scrollElement,
    scrollableStickyUpperOffset = 24,
    scrollableStickyLowerOffset = 24,
  },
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
  let destroyed = false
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
    __AddInlineStyle(row.element, 'z-index', active ? 1 : 0)
    __AddInlineStyle(
      row.element,
      'transition',
      'transform ' + (dragging ? 0 : 160) + 'ms ease-out',
    )
    __AddInlineStyle(row.element, 'transform', 'translateY(' + distance + 'px)')
  }
  function paint(next) {
    const original = positions(rows)
    const target = positions(next)
    next.forEach((row, i) => {
      moveRow(row, target[i] - original[row.index], false)
    })
    flush()
  }
  // The pointer can be stationary while a scrollable boundary moves.
  // Measure once per drag, then include the scroll delta in the drop slot.
  let frame
  let session
  function stopScroll() {
    if (frame !== undefined) cancelAnimationFrame(frame)
    frame = session = undefined
  }
  function autoScroll() {
    frame = undefined
    if (!session?.viewport || !session.content || !session.pointer) return
    const { viewport, content, pointer, scroll, update } = session
    const direction = pointer.y < viewport.top + scrollableStickyUpperOffset
      ? -1
      : (pointer.y
          > viewport.top + viewport.height - scrollableStickyLowerOffset
        ? 1
        : 0)
    if (!direction) return
    const min = Math.min(0, content.top - viewport.top)
    const max = Math.max(
      0,
      content.top + content.height - viewport.top - viewport.height,
    )
    const delta = clamp(session.delta + direction * 8, min, max)
    if (delta === session.delta) return
    __InvokeUIMethod(
      scroll,
      'scrollBy',
      { offset: delta - session.delta },
      () => {},
    )
    session.delta = delta
    update(pointer.dy + delta)
    frame = requestAnimationFrame(autoScroll)
  }
  function scheduleScroll() {
    if (frame === undefined) frame = requestAnimationFrame(autoScroll)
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
    function update(dy) {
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
    }
    off.push(pan(row.handle ?? row.element, {
      start() {
        if (dragging) return
        dragging = row
        onDragChange?.(true)
        if (destroyed) return
        from = order.indexOf(row)
        previous = positions(order)
        original = positions(rows)
        start = previous[from] - original[row.index]
        const scroll = scrollElement?.()
        if (!scroll) return
        const current = { scroll, update, delta: 0 }
        session = current
        measure(scroll, rect => {
          if (session !== current) return
          current.viewport = rect
          scheduleScroll()
        })
        measure(element, rect => {
          if (session !== current) return
          current.content = rect
          scheduleScroll()
        })
      },
      move(point) {
        if (dragging !== row) return
        if (session) {
          session.pointer = point
          scheduleScroll()
        }
        update(point.dy + (session?.delta ?? 0))
      },
      cancel() {
        if (dragging !== row) return
        stopScroll()
        dragging = undefined
        onDragChange?.(false)
        if (destroyed) return
        paint(order)
      },
      end({ dy }) {
        if (dragging !== row) return
        dy += session?.delta ?? 0
        stopScroll()
        dragging = undefined
        onDragChange?.(false)
        if (destroyed) return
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
    destroy() {
      if (destroyed) return
      destroyed = true
      stopScroll()
      off.forEach(stop => stop())
      if (dragging) {
        dragging = undefined
        onDragChange?.(false)
      }
    },
  }
}
