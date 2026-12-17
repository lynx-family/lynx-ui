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
  styled(displayArea, 'flex-shrink:0')
  styled(actionArea, 'flex-shrink:0')
  const element = styled(view(className, row), 'overflow:hidden')
  let width = 0
  let open = false
  let offset = 0
  function paint(value, animate = true) {
    offset = value
    styled(
      row,
      'height:100%;width:max-content;display:flex;flex-direction:row;flex-shrink:0;transform:translateX('
        + value + 'px);transition:transform ' + (animate ? 200 : 0)
        + 'ms ease-out',
    )
    flush()
  }
  function setOpen(value) {
    if (value !== open) onChange?.(value)
    open = value
    paint(open ? -width : 0)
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
      start: onSwipeStart,
      move({ dx }) {
        paint(clamp((open ? -width : 0) + dx, -width, 0), false)
      },
      cancel() {
        setOpen(open)
      },
      end() {
        setOpen(offset < -width / 2)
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
