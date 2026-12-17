// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { createOverlay } from '../overlay/index.js'
import { detail, flush, listen, styled, view } from '../shared/elements.js'
import { clamp, pan } from '../shared/pan.js'

export function createSheet(parent, options) {
  const {
    content,
    contentClass,
    snapPoints = ['50%'],
    initialSnap = 0,
    duration = 220,
  } = options
  // Percentage snap points use the screen height, including the host insets.
  const info = globalThis.lynx?.SystemInfo
  const screenHeight = info?.pixelRatio > 0
    ? info.pixelHeight / info.pixelRatio
    : undefined
  let index = initialSnap
  let height = 0
  const panel = view(contentClass, content)
  function paint(offset, animate = true) {
    const point = snapPoints[index]
    const size =
      screenHeight && typeof point === 'string' && point.endsWith('%')
        ? screenHeight * Number.parseFloat(point) / 100
        : point
    styled(
      panel,
      'position:absolute;left:0;bottom:0;width:100%;height:'
        + (typeof size === 'number' ? size + 'px' : size)
        + ';transition:transform ' + (animate ? duration : 0)
        + 'ms ease-out;transform:translateY(' + offset + ')',
    )
  }
  const sheet = createOverlay(parent, {
    ...options,
    duration,
    content: panel,
    render(phase, open) {
      paint(open ? '0px' : '100%')
    },
  })
  const off = listen(panel, 'layoutchange', event => {
    height = detail(event).height
  })
  function snapTo(next) {
    index = clamp(next, 0, snapPoints.length - 1)
    if (sheet.isOpen()) {
      paint('0px')
      flush()
    } else sheet.show()
    options.onSnapChange?.(index)
  }
  const stop = pan(panel, {
    move({ dy }) {
      paint(Math.max(0, dy) + 'px', false)
      flush()
    },
    end({ dy }) {
      if (dy > Math.max(48, height / 4) && index === 0) sheet.hide()
      else snapTo(index + (Math.abs(dy) > 48 ? -Math.sign(dy) : 0))
    },
    cancel() {
      paint('0px')
      flush()
    },
  })
  return {
    ...sheet,
    snapTo,
    open: sheet.show,
    close: sheet.hide,
    destroy() {
      off()
      stop()
      sheet.destroy()
    },
  }
}
