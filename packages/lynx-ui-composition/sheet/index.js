// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { createOverlay } from '../overlay/index.js'
import {
  attributes,
  detail,
  flush,
  listen,
  styled,
  view,
} from '../shared/elements.js'
import { afterPaint, motion, spring } from '../shared/motion.js'
import { clamp, pan } from '../shared/pan.js'

export function createSheet(parent, options) {
  const {
    content,
    contentClass,
    snapPoints = ['50%'],
    initialSnap = 0,
    duration = 420,
  } = options
  const info = LynxRuntime.getSystemInfo()
  let side = options.side ?? 'bottom'
  if (side === 'start') side = options.enableRTL ? 'right' : 'left'
  if (side === 'end') side = options.enableRTL ? 'left' : 'right'
  const horizontal = side === 'left' || side === 'right'
  const sign = side === 'top' || side === 'left' ? -1 : 1
  const axis = horizontal ? 'width' : 'height'
  const pixels = horizontal ? info?.pixelWidth : info?.pixelHeight
  let viewport = options.viewportSize
    ?? (info?.pixelRatio > 0 ? pixels / info.pixelRatio : 0)
  const movement = point => sign * (horizontal ? point.dx : point.dy)
  function sizeAt(i) {
    const point = snapPoints[i]
    return viewport && typeof point === 'string' && point.endsWith('%')
      ? viewport * Number.parseFloat(point) / 100
      : point
  }
  let index = initialSnap
  let height = 0
  // Move a single native container. On iOS painting the rounded surface
  // directly on the translating layer can leave it trailing its children.
  const surface = attributes(view(contentClass, content), { flatten: false })
  const fixed = horizontal ? 'top:0;height:100%' : 'left:0;width:100%'
  const transform = horizontal ? 'translateX' : 'translateY'
  const panel = attributes(view('', surface), { flatten: false })
  // A backdrop outside the positioner covers the entire window, even if
  // the sheet is constrained to a single pane.
  const positioned = options.positionerStyle
    ? styled(view('', panel), 'position:absolute;' + options.positionerStyle)
    : panel
  let origin = 0
  let dragging = false
  let cancelEntry
  let setBackdropOpacity
  let surfaceStyle = options.surfaceStyle ?? ''
  const slide = motion([1], ([offset]) => paint(offset))
  function paint(offset) {
    // Both layers follow the same progress on entry, exit and drag.
    const size = sizeAt(index)
    const extent = typeof size === 'number' ? size : height
    const largest = snapPoints.reduce((max, _, i) => {
      const value = sizeAt(i)
      return typeof value === 'number' ? Math.max(value, max) : max
    }, extent)
    setBackdropOpacity?.(
      clamp((1 - offset) * (largest ? extent / largest : 1), 0, 1),
    )
    options.onVisibleSize?.(extent * (1 - offset), extent)
    const fit = size === 'fit'
    const translate = typeof size === 'number'
      ? sign * size * offset + 'px'
      : sign * offset * 100 + '%'
    const length = fit
      ? 'max-content'
      : (typeof size === 'number'
        ? size + 'px'
        : size)
    styled(
      surface,
      (horizontal ? 'height:100%' : 'width:100%')
        + (fit ? '' : ';' + axis + ':100%') + ';' + surfaceStyle,
    )
    styled(
      panel,
      'position:absolute;' + fixed + ';' + side + ':0;' + axis + ':' + length
        + ';transform:' + transform + '(' + translate + ')',
    )
  }
  function settle(offset, snap = false) {
    // Entry/exit use the presence spring. Moving between detents uses the
    // more heavily damped snap spring and may outlast the presence phase.
    const config = snap ? options.snapAnimation : undefined
    if (snap && config?.type === 'tween') {
      slide.set([offset], duration ? config.duration ?? 400 : 0, config.ease)
      return
    }
    const transition = snap
      ? { stiffness: 200, damping: 60, ...config }
      : undefined
    // At 200/60 the residual displacement is below 0.25px for a 1,000px
    // sheet after 2.4s. A zero-duration sheet must still update immediately.
    const time = snap && duration ? 2400 : duration
    slide.set([offset], time, t => spring(t * time / 1000, transition))
  }
  const sheet = createOverlay(parent, {
    ...options,
    duration,
    content: positioned,
    // Commit the starting position and transparent backdrop together before
    // starting the spring. A quick dismissal cancels the pending frame.
    prepare: options.prepare ?? (duration > 0
      ? transition => {
        cancelEntry = afterPaint(() => {
          cancelEntry = undefined
          transition()
        })
      }
      : undefined),
    render(phase, open, setOpacity) {
      cancelEntry?.()
      cancelEntry = undefined
      setBackdropOpacity = setOpacity
      options.onPresenceChange?.(
        phase === 'left' ? 'exited' : (phase === 'leaving' ? 'exiting' : phase),
      )
      if (phase === 'entering') notifySnap(duration > 0)
      if (phase === 'entered' && dragging) return
      if (phase === 'entering' || phase === 'leaving') settle(open ? 0 : 1)
      else if (phase !== 'measuring' || slide.read()[0] === 1) {
        slide.set([open ? 0 : 1])
      }
    },
  })
  const off = listen(panel, 'layoutchange', event => {
    height = detail(event)[axis]
  })
  function notifySnap(animated) {
    const size = sizeAt(index)
    options.onSnapStart?.(
      index,
      typeof size === 'number' ? size : height,
      animated,
    )
  }
  function snapTo(next, { animate = true } = {}) {
    const previous = sizeAt(index)
    index = clamp(next, 0, snapPoints.length - 1)
    if (sheet.isOpen()) {
      notifySnap(animate)
      // Keep the visible edge continuous when switching detents.
      const size = sizeAt(index)
      const visible = (1 - slide.read()[0])
        * (typeof previous === 'number' ? previous : height)
      if (animate && typeof size === 'number' && size > 0 && visible > 0) {
        slide.set([1 - visible / size])
      } else paint(slide.read()[0])
      if (animate) settle(0, true)
      else slide.set([0])
      flush()
    } else sheet.show()
    options.onSnapChange?.(
      index,
      typeof sizeAt(index) === 'number' ? sizeAt(index) : height,
    )
  }
  const stop = pan(panel, {
    start() {
      dragging = false
    },
    move(point) {
      const dy = movement(point)
      if (options.scrollOffset?.() > 0) return
      if (height <= 0) return
      // A tap on a nested control must not stop or restart a running snap.
      if (!dragging) {
        if (Math.abs(dy) < 2) return
        dragging = true
        options.onDragStart?.()
        slide.stop()
        origin = slide.read()[0]
      }
      const largest = sizeAt(snapPoints.length - 1)
      const min = typeof largest === 'number'
        ? Math.min(0, 1 - largest / height)
        : 0
      slide.set([clamp(origin + dy / height, min, 1)])
      flush()
    },
    end(point) {
      if (!dragging) return
      const dy = options.scrollOffset?.() > 0 ? 0 : movement(point)
      dragging = false
      if (dy > Math.max(48, height / 4) && index === 0) sheet.hide()
      else snapTo(index + (Math.abs(dy) > 48 ? -Math.sign(dy) : 0))
    },
    cancel() {
      if (!dragging) return
      dragging = false
      paint(slide.read()[0])
      settle(0, true)
      flush()
    },
  })
  return {
    ...sheet,
    setPositioner(style, size) {
      if (positioned === panel) return
      styled(positioned, 'position:absolute;' + style)
      if (size != null) viewport = size
      paint(slide.read()[0])
      if (sheet.isOpen()) flush()
    },
    setSurfaceStyle(style) {
      surfaceStyle = style
      paint(slide.read()[0])
      if (sheet.isOpen()) flush()
    },
    snapTo,
    open: sheet.show,
    close: sheet.hide,
    destroy() {
      cancelEntry?.()
      slide.stop()
      off()
      stop()
      sheet.destroy()
    },
  }
}
