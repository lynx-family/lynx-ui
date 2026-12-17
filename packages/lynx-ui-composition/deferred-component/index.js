// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { append, flush, measure } from '../shared/elements.js'
import { mountClient } from '../shared/mount.js'

export function createDeferredComponent(
  parent,
  { delayFrames = 1, placeholder, render },
) {
  let child
  let destroyed = false
  let client
  let frame
  function mount() {
    if (destroyed) return
    client?.destroy()
    client = undefined
    if (child) __RemoveElement(parent, child)
    child = render()
    append(parent, child)
    flush()
  }
  if (Number.isFinite(delayFrames) && delayFrames >= 1) {
    if (placeholder) {
      child = placeholder
      append(parent, child)
    }
    client = mountClient('deferred', mount)
    // Wait until the placeholder has had a layout pass before scheduling
    // additional frames. A parent can be reused without another layoutchange.
    frame = requestAnimationFrame(() => {
      frame = undefined
      measure(parent, () =>
        client?.request({
          kind: 'layout',
          remaining: Math.floor(delayFrames) - 1,
        }))
    })
  } else mount()
  return {
    isPending: () => !!client,
    destroy() {
      if (destroyed) return
      destroyed = true
      client?.destroy()
      client = undefined
      if (frame !== undefined) cancelAnimationFrame(frame)
      frame = undefined
      if (child) __RemoveElement(parent, child)
      flush()
    },
  }
}
