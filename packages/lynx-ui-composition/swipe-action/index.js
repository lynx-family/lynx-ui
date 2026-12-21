// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { detail, flush, listen, styled, view } from '../shared/elements.js'
import { clamp, pan } from '../shared/pan.js'

export function createSwipeAction(
  {
    className,
    displayArea,
    actionArea,
    enableSwipe = true,
    onAction,
    onChange,
    onSwipeStart,
    onSwipeEnd,
  },
) {
  const row = styled(
    view('', displayArea, actionArea),
    'height:100%;width:max-content;display:flex;flex-direction:row;flex-shrink:0',
  )
  __AddInlineStyle(displayArea, 'flex-shrink', 0)
  __AddInlineStyle(actionArea, 'flex-shrink', 0)
  const element = styled(view(className, row), 'overflow:hidden')
  let width = 0
  let open = false
  let axis
  function paint(value, animate = true) {
    styled(
      row,
      'height:100%;width:max-content;display:flex;flex-direction:row;flex-shrink:0;transform:translateX('
        + value + 'px);transition:transform ' + (animate ? 350 : 0)
        + 'ms cubic-bezier(0,0,0.4,1)',
    )
    flush()
  }
  function setOpen(value) {
    const changed = value !== open
    open = value
    paint(open ? -width : 0)
    if (changed) onChange?.(value)
  }
  function horizontal({ dx, dy }) {
    if (!axis && Math.max(Math.abs(dx), Math.abs(dy)) >= 3) {
      axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
      if (axis === 'x') onSwipeStart?.()
    }
    return axis === 'x'
  }
  function offset(dx) {
    return clamp((open ? -width : 0) + dx, -width, 0)
  }
  const off = [
    listen(actionArea, 'layoutchange', event => {
      width = detail(event).width
      if (open) paint(-width, false)
    }),
    listen(actionArea, 'tap', () => onAction?.()),
    listen(displayArea, 'tap', () => setOpen(false)),
  ]
  if (enableSwipe) {
    off.push(pan(row, {
      start() {
        axis = undefined
      },
      move(point) {
        if (horizontal(point)) paint(offset(point.dx), false)
      },
      cancel() {
        if (axis === 'x') setOpen(open)
      },
      end(point) {
        if (!horizontal(point)) return
        setOpen(offset(point.dx) < -width / 2)
        onSwipeEnd?.(open)
      },
    }))
  }
  return {
    element,
    showActionArea: () => setOpen(true),
    closeActionArea: () => setOpen(false),
    toggle: () => setOpen(!open),
    isOpen: () => open,
    destroy: () => off.forEach(stop => stop()),
  }
}
