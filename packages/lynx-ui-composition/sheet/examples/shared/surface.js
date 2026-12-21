// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { panel, trigger } from './demo.js'
import {
  action,
  disposeTogether,
  screenSize,
} from '../../../examples/shared/demo.js'
import {
  append,
  detail,
  flush,
  listen,
  styled,
  text,
  view,
} from '../../../shared/elements.js'
import { motion, spring } from '../../../shared/motion.js'
import { clamp } from '../../../shared/pan.js'

export function surfaceAction(label, fn) {
  return action('surface-action', 'surface-action-text', label, fn)
}
export function launch(root, title, copy, label, open) {
  __SetClasses(root, 'demo-container surface-stage lunaris-dark')
  append(
    root,
    view(
      'surface-launcher',
      text('surface-title', title),
      copy ? text('surface-copy', copy) : null,
      trigger(label, open),
    ),
  )
}
export function chapters() {
  return Array.from(
    { length: 16 },
    (_, i) =>
      view(
        'surface-row',
        text('surface-row-title', 'Chapter ' + (i + 1)),
        text(
          'surface-row-copy',
          'Keep reading as the panel changes size. The text stays at its natural size and wraps to the available width.',
        ),
      ),
  )
}

// Measure the space already occupied by the handle and header. Only pad
// the part of the body that still intersects the host's unsafe area.
export function insetBody(
  className,
  children,
  insets,
  { nested = true, horizontal = false } = {},
) {
  const axis = horizontal
    ? 'min-width:0;height:100%'
    : 'min-height:0;width:100%'
  const style = 'display:flex;flex-direction:column;overflow:hidden;'
    + (nested ? 'flex:1;' + axis : 'width:100%')
  const body = styled(
    view(className, ...children),
    nested ? 'flex-grow:1;flex-shrink:1;' + axis : '',
  )
  const element = styled(view('', body), style)
  let padding
  let height
  let bounds
  function update(next) {
    bounds = next
    const { top, right, bottom, left, extent } = next
    const above = nested && !horizontal && height
      ? Math.max(0, extent - height)
      : 0
    const value = [
      (insets.top ?? 0) - top - above,
      (insets.right ?? 0) - right,
      (insets.bottom ?? 0) - bottom,
      (insets.left ?? 0) - left,
    ].map(n => Math.max(0, n) + 'px').join(' ')
    if (padding === value) return false
    padding = value
    styled(element, style + ';padding:' + value)
    return true
  }
  const destroy = listen(element, 'layoutchange', event => {
    height = detail(event).height
    if (bounds && update(bounds)) flush()
  })
  return { body, element, update, destroy }
}

// Width and corner animation are independent of the panel's snap spring.
export function surfacePanel(
  root,
  { frame, body, viewport = screenSize(), springWidth = false, ...options },
) {
  let bounds = {}
  function style(amount) {
    const {
      width = viewport.width,
      bottom = 0,
      radius,
      topOnly,
      transition = 'none',
    } = frame(viewport.width, clamp(amount, 0, 1))
    const gap = Math.max(0, (viewport.width - width) / 2)
    bounds = { left: gap, right: gap, bottom, top: 0 }
    let value = 'position:relative;width:' + width + 'px;left:' + gap
      + 'px;transition:' + transition
    if (bottom) value += ';transform:translateY(-' + bottom + 'px)'
    if (radius != null) {
      value += topOnly
        ? ';border-top-left-radius:' + radius + 'px;border-top-right-radius:'
          + radius + 'px'
        : ';border-radius:' + radius + 'px'
    }
    return value
  }
  const widthMotion = motion(
    [0],
    ([amount]) => sheet.setSurfaceStyle(style(amount)),
  )
  function resize(amount, animate = false) {
    widthMotion.set(
      [amount],
      animate ? 420 : 0,
      t => spring(t * 0.42, { stiffness: 260, damping: 28 }),
    )
  }
  const sheet = panel(root, {
    innerClass: 'surface-layout',
    ...options,
    surfaceStyle: style(0),
    onVisibleSize(size, extent, viewportSize) {
      const height = options.positionerStyle ? viewport.height : viewportSize
      body?.update({ ...bounds, top: height - size - bounds.bottom, extent })
    },
    onDragStart: widthMotion.stop,
    onPresenceChange(phase) {
      if (phase === 'exiting' || phase === 'exited') widthMotion.stop()
      if (phase === 'entering') resize(0)
    },
    onSnapStart(index, size, animated) {
      if (springWidth) {
        resize(index === options.snapPoints.length - 1 ? 1 : 0, animated)
      }
      options.onSnapStart?.(index, size, animated)
    },
  })
  const off = options.positionerStyle
    ? null
    : listen(root, 'layoutchange', e => {
      const { width, height } = detail(e)
      if (width > 0 && width !== viewport.width) {
        viewport.width = width
        sheet.setSurfaceStyle(style(widthMotion.read()[0]))
      }
      if (height > 0) viewport.height = height
    })
  return {
    ...sheet,
    resize,
    redraw: () => sheet.setSurfaceStyle(style(widthMotion.read()[0])),
    ...disposeTogether(off, widthMotion.stop, body, sheet),
  }
}
