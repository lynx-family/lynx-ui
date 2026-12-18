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
  let openingIndex
  let destroyed = false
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
  let scrollStart = 0
  let remaining
  let dragging = false
  let snapping = false
  let revision = 0
  let entering = false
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
    const visible = extent * (1 - offset)
    options.onVisibleSize?.(visible, extent, viewport)
    options.onScrollEnabled?.(
      visible >= largest - 0.5 && remaining === undefined,
    )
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
  function settle(offset, snap = false, complete = undefined) {
    // Entry/exit use the presence spring. Moving between detents uses the
    // more heavily damped snap spring and may outlast the presence phase.
    const config = snap ? options.snapAnimation : undefined
    if (snap && config?.type === 'tween') {
      slide.set(
        [offset],
        duration ? config.duration ?? 400 : 0,
        config.ease,
        complete,
      )
      return
    }
    const transition = snap
      ? { stiffness: 200, damping: 60, ...config }
      : undefined
    // At 200/60 the residual displacement is below 0.25px for a 1,000px
    // sheet after 2.4s. A zero-duration sheet must still update immediately.
    const time = snap && duration ? 2400 : duration
    slide.set(
      [offset],
      time,
      t => spring(t * time / 1000, transition),
      complete,
    )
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
      if (phase === 'leaving' || phase === 'left') {
        remaining = undefined
        revision++
        dragging = snapping = entering = false
      }
      if (phase === 'measuring') {
        revision++
        index = openingIndex ?? initialSnap
        openingIndex = undefined
        entering = true
      }
      const token = revision
      options.onPresenceChange?.(
        phase === 'left' ? 'exited' : (phase === 'leaving' ? 'exiting' : phase),
      )
      if (revision !== token) return
      if (open && (dragging || snapping || !entering)) return
      if (phase === 'entering' || phase === 'leaving') settle(open ? 0 : 1)
      else if (phase !== 'measuring' || slide.read()[0] === 1) {
        slide.set([open ? 0 : 1])
        if (phase === 'entered') {
          entering = false
          completeSnap()
        }
      }
    },
  })
  const off = listen(panel, 'layoutchange', event => {
    height = detail(event)[axis]
  })
  // A host can embed Lynx below a navigation bar. Use the actual
  // overlay dimensions once available, unless a pane supplied its size.
  const offViewport = listen(sheet.element, 'layoutchange', event => {
    const length = detail(event)[axis]
    if (options.viewportSize != null || !(length > 0) || viewport === length) {
      return
    }
    viewport = length
    paint(slide.read()[0])
    flush()
  })
  function notifySnap(animated) {
    const size = sizeAt(index)
    options.onSnapStart?.(
      index,
      typeof size === 'number' ? size : height,
      animated,
    )
  }
  function completeSnap() {
    snapping = false
    const size = sizeAt(index)
    options.onSnapChange?.(index, typeof size === 'number' ? size : height)
  }
  function snapTo(next, { animate = true } = {}) {
    const token = ++revision
    const previous = sizeAt(index)
    if (destroyed || !Number.isFinite(next)) return
    index = clamp(Math.trunc(next), 0, snapPoints.length - 1)
    if (!sheet.isOpen()) {
      if (index !== initialSnap) notifySnap(animate)
      if (token === revision) {
        openingIndex = index
        sheet.show()
      }
      return
    }
    entering = false
    dragging = false
    snapping = true
    notifySnap(animate)
    if (token !== revision) return
    // Keep the visible edge continuous when switching detents.
    const size = sizeAt(index)
    const visible = (1 - slide.read()[0])
      * (typeof previous === 'number' ? previous : height)
    if (animate && typeof size === 'number' && size > 0 && visible > 0) {
      slide.set([1 - visible / size])
    } else paint(slide.read()[0])
    if (animate) settle(0, true, completeSnap)
    else slide.set([0], 0, undefined, completeSnap)
    flush()
  }
  // Until release the same pointer drives scrollBy. Letting native
  // scrolling take it as well would apply the remaining drag twice.
  function releaseScroll() {
    if (remaining === undefined) return
    remaining = undefined
    options.onScrollEnabled?.(true)
    flush()
  }
  const stop = pan(panel, {
    start() {
      scrollStart = Math.max(0, options.scrollOffset?.() ?? 0)
      remaining = undefined
      dragging = false
    },
    move(point) {
      if (!sheet.isOpen()) return
      const dy = movement(point) - scrollStart
      if (remaining !== undefined) {
        options.scrollBy(remaining - dy)
        remaining = dy
        return
      }
      if (options.scrollOffset?.() > 0) return
      if (
        options.scrollBy && index === snapPoints.length - 1 && dy <= 0
        && !dragging
      ) return
      if (height <= 0) return
      // A tap on a nested control must not stop or restart a running snap.
      if (!dragging) {
        if (Math.abs(dy) < 2) return
        revision++
        snapping = entering = false
        dragging = true
        slide.stop()
        origin = slide.read()[0]
        options.onDragStart?.()
        if (!dragging) return
      }
      const largest = sizeAt(snapPoints.length - 1)
      const min = typeof largest === 'number'
        ? Math.min(0, 1 - largest / height)
        : 0
      // Transfer the unconsumed part of a continuous drag to the inner
      // scroller when the sheet reaches its largest detent.
      if (options.scrollBy && min < 0 && origin + dy / height <= min) {
        remaining = (min - origin) * height
        snapTo(snapPoints.length - 1, { animate: false })
        options.scrollBy(remaining - dy)
        remaining = dy
        return
      }
      slide.set([clamp(origin + dy / height, min, 1)])
      flush()
    },
    end(point) {
      releaseScroll()
      if (!dragging || !sheet.isOpen()) return
      const dy = options.scrollOffset?.() > 0
        ? 0
        : movement(point) - scrollStart
      dragging = false
      if (dy > Math.max(48, height / 4) && index === 0) sheet.hide()
      else snapTo(index + (Math.abs(dy) > 48 ? -Math.sign(dy) : 0))
    },
    cancel() {
      releaseScroll()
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
      if (destroyed) return
      destroyed = true
      offViewport()
      cancelEntry?.()
      slide.stop()
      off()
      stop()
      revision++
      sheet.destroy()
      __RemoveElement(surface, content)
    },
  }
}
