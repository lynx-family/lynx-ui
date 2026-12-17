// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { createPresence } from '../presence/index.js'
import { flush, styled, view } from '../shared/elements.js'
import { pan } from '../shared/pan.js'

export function createToast(parent, options) {
  const {
    className,
    content,
    duration = 100,
    autoCloseDelay = 0,
    draggable = false,
    swipeDirection = 'top',
  } = options
  const element = styled(
    view(className, content),
    'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none',
  )
  let inset = 0
  const sign = swipeDirection === 'top' ? -1 : 1
  let timer
  let destroyed = false
  function paint(offset, animate = true) {
    styled(
      content,
      'pointer-events:auto;transition:transform ' + (animate ? duration : 0)
        + 'ms ease-out;transform:translateY(' + (offset - inset) + 'px)',
    )
  }
  const presence = createPresence(parent, {
    ...options,
    element,
    duration,
    prepare(ready) {
      // Screen-relative overlays include the part of the screen above the host.
      __InvokeUIMethod(__GetPageElement(), 'boundingClientRect', {
        relativeTo: 'screen',
        androidEnableTransformProps: true,
      }, result => {
        if (destroyed) return
        inset = result.data?.top ?? 0
        ready()
      })
    },
    render(phase) {
      paint(phase === 'entering' || phase === 'entered' ? 0 : sign * 240)
    },
  })
  function hide() {
    if (timer !== undefined) clearTimeout(timer)
    presence.hide()
  }
  function show() {
    if (destroyed) return
    if (timer !== undefined) clearTimeout(timer)
    presence.show()
    if (autoCloseDelay > 0) timer = setTimeout(hide, autoCloseDelay)
  }
  const stop = draggable
    ? pan(content, {
      move({ dy }) {
        paint(sign * Math.max(0, dy * sign), false)
        flush()
      },
      end({ dy }) {
        if (dy * sign > 28) hide()
        else {
          paint(0)
          flush()
        }
      },
      cancel() {
        paint(0)
        flush()
      },
    })
    : () => {}
  if (options.show) show()
  return {
    element,
    isOpen: presence.isOpen,
    show,
    hide,
    destroy() {
      destroyed = true
      if (timer !== undefined) clearTimeout(timer)
      stop()
      presence.destroy()
    },
  }
}
