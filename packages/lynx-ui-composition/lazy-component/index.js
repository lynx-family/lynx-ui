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

// Recheck on scroll as well as layout: the viewport can move without resizing the placeholder.
export function createLazyComponent(
  {
    render,
    estimatedStyle,
    viewport = __GetPageElement(),
    margin = 0,
    unmountOnExit = false,
  },
) {
  const element = attributes(styled(view(''), estimatedStyle), {
    flatten: false,
  })
  let content
  let revision = 0
  let frame
  let destroyed = false
  function check() {
    if (destroyed || frame !== undefined || (content && !unmountOnExit)) return
    frame = requestAnimationFrame(() => {
      frame = undefined
      const token = ++revision
      measure(viewport, outer =>
        measure(element, inner => {
          if (token !== revision || destroyed) return
          const visible = inner.width > 0 && inner.height > 0
            && inner.top < outer.top + outer.height + margin
            && inner.top + inner.height > outer.top - margin
            && inner.left < outer.left + outer.width + margin
            && inner.left + inner.width > outer.left - margin
          if (visible && !content) {
            content = render()
            append(element, content)
            flush()
          } else if (!visible && content && unmountOnExit) {
            __RemoveElement(element, content)
            content = null
            flush()
          }
        }))
    })
  }
  const off = [
    listen(element, 'layoutchange', check),
    listen(viewport, 'scroll', check, { capture: true }),
  ]
  check()
  return {
    element,
    check,
    isMounted: () => !!content,
    destroy() {
      destroyed = true
      revision++
      if (frame !== undefined) cancelAnimationFrame(frame)
      off.forEach(stop => stop())
    },
  }
}
