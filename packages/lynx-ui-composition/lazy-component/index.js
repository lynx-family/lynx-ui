// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  append,
  attributes,
  flush,
  listen,
  measure,
  styled,
  view,
} from '../shared/elements.js'
import { mountClient } from '../shared/mount.js'

function rect({ left, top, width, height }) {
  return { left, top, width, height }
}

// Recheck on scroll as well as layout: the viewport can move without resizing the placeholder.
export function createLazyComponent(
  {
    render,
    estimatedStyle,
    viewport,
    margin = 0,
    unmountOnExit = false,
  },
) {
  const element = attributes(
    styled(view(''), 'min-width:1px;min-height:1px;' + (estimatedStyle ?? '')),
    {
      flatten: false,
    },
  )
  let content
  let revision = 0
  let frame
  let destroyed = false
  const client = mountClient('lazy', visible => {
    if (visible && !content) {
      content = render()
      append(element, content)
      flush()
    } else if (!visible && content && unmountOnExit) {
      __RemoveElement(element, content)
      content = null
      flush()
    }
  })
  // The placeholder is attached after the factory returns. Native scroll
  // events must be observed on the scrolling node, not in page capture.
  let scrollTarget
  let stopScroll
  function resolveViewport() {
    if (viewport) return viewport
    for (let node = __GetParent(element); node; node = __GetParent(node)) {
      const tag = __GetTag(node)
      if (tag === 'scroll-view' || tag === 'list') return node
    }
    return __GetPageElement()
  }
  function bindViewport() {
    const target = resolveViewport()
    const uid = __GetElementUniqueID(target)
    if (scrollTarget !== uid) {
      stopScroll?.()
      scrollTarget = uid
      const stop = listen(target, 'scroll', check)
      const stopResize = listen(target, 'layoutchange', check)
      stopScroll = () => {
        stop()
        stopResize()
      }
    }
    return target
  }
  function check() {
    if (destroyed || frame !== undefined || (content && !unmountOnExit)) return
    client.cancel()
    const token = ++revision
    frame = requestAnimationFrame(() => {
      frame = undefined
      measure(bindViewport(), outer => {
        if (token !== revision || destroyed) return
        measure(element, inner => {
          if (token !== revision || destroyed) return
          client.request({
            kind: 'visibility',
            inner: rect(inner),
            outer: rect(outer),
            margin,
          })
        })
      })
    })
  }
  // Bind before the first native commit. A frame callback is already too
  // late for hosts that decide whether to emit scroll during view creation.
  if (viewport) bindViewport()
  else {
    Promise.resolve().then(() => {
      if (!destroyed) bindViewport()
    })
  }
  const stopLayout = listen(element, 'layoutchange', check)
  check()
  return {
    element,
    check,
    isMounted: () => !!content,
    destroy() {
      destroyed = true
      client.destroy()
      revision++
      if (frame !== undefined) cancelAnimationFrame(frame)
      stopLayout()
      stopScroll?.()
    },
  }
}
