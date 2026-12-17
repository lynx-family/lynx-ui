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
  // Percentage snap points use the screen height, including the host insets.
  const info = globalThis.lynx?.SystemInfo
  const screenHeight = info?.pixelRatio > 0
    ? info.pixelHeight / info.pixelRatio
    : undefined
  let index = initialSnap
  let height = 0
  // Move a single native container. On iOS painting the rounded surface
  // directly on the translating layer can leave it trailing its children.
  const surface = attributes(view(contentClass, content), { flatten: false })
  styled(surface, 'width:100%;height:100%')
  const panel = attributes(view('', surface), { flatten: false })
  let origin = 0
  let dragging = false
  let cancelEntry
  let setBackdropOpacity
  const slide = motion([1], ([offset]) => paint(offset))
  function paint(offset) {
    // Both layers follow the same progress on entry, exit and drag.
    setBackdropOpacity?.(clamp(1 - offset, 0, 1))
    const point = snapPoints[index]
    const size =
      screenHeight && typeof point === 'string' && point.endsWith('%')
        ? screenHeight * Number.parseFloat(point) / 100
        : point
    const translate = typeof size === 'number'
      ? size * offset + 'px'
      : offset * 100 + '%'
    styled(
      panel,
      'position:absolute;left:0;bottom:0;width:100%;height:'
        + (typeof size === 'number' ? size + 'px' : size)
        + ';transform:translateY(' + translate + ')',
    )
  }
  function settle(offset) {
    slide.set([offset], duration, t => spring(t * 0.42))
  }
  const sheet = createOverlay(parent, {
    ...options,
    duration,
    content: panel,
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
      if (phase === 'entered' && dragging) return
      if (phase === 'entering' || phase === 'leaving') settle(open ? 0 : 1)
      else if (phase !== 'measuring' || slide.read()[0] === 1) {
        slide.set([open ? 0 : 1])
      }
    },
  })
  const off = listen(panel, 'layoutchange', event => {
    height = detail(event).height
  })
  function snapTo(next) {
    index = clamp(next, 0, snapPoints.length - 1)
    if (sheet.isOpen()) {
      paint(slide.read()[0])
      settle(0)
      flush()
    } else sheet.show()
    options.onSnapChange?.(index)
  }
  const stop = pan(panel, {
    start() {
      dragging = true
      slide.stop()
      origin = slide.read()[0]
    },
    move({ dy }) {
      if (height <= 0) return
      slide.set([clamp(origin + dy / height, 0, 1)])
      flush()
    },
    end({ dy }) {
      dragging = false
      if (dy > Math.max(48, height / 4) && index === 0) sheet.hide()
      else snapTo(index + (Math.abs(dy) > 48 ? -Math.sign(dy) : 0))
    },
    cancel() {
      dragging = false
      paint(slide.read()[0])
      settle(0)
      flush()
    },
  })
  return {
    ...sheet,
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
