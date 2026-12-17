// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { append, flush } from '../shared/elements.js'

export function createDeferredComponent(
  parent,
  { delayFrames = 1, placeholder, render },
) {
  let frame
  let child
  let destroyed = false
  function schedule(remaining) {
    if (remaining > 0) {
      frame = requestAnimationFrame(() => schedule(remaining - 1))
      return
    }
    frame = undefined
    if (destroyed) return
    if (child) __RemoveElement(parent, child)
    child = render()
    append(parent, child)
    flush()
  }
  if (delayFrames > 0 && placeholder) {
    child = placeholder
    append(parent, child)
  }
  schedule(delayFrames)
  return {
    isPending: () => frame !== undefined,
    destroy() {
      if (destroyed) return
      destroyed = true
      if (frame !== undefined) cancelAnimationFrame(frame)
      frame = undefined
      if (child) __RemoveElement(parent, child)
      flush()
    },
  }
}
