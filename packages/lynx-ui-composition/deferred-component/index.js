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
  let timeout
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
    function schedule() {
      if (timeout === undefined) return
      clearTimeout(timeout)
      timeout = undefined
      if (frame !== undefined) cancelAnimationFrame(frame)
      frame = undefined
      client?.request({
        kind: 'layout',
        remaining: Math.floor(delayFrames) - 1,
      })
    }
    let retries = 2
    function check() {
      frame = undefined
      // Bound the wait even when native never delivers a response.
      timeout ??= setTimeout(schedule, 250)
      measure(parent, schedule, () => {
        if (!client || timeout === undefined) return
        // A transient measurement failure must not strand the placeholder.
        if (retries-- > 0) frame = requestAnimationFrame(check)
        else schedule()
      })
    }
    frame = requestAnimationFrame(check)
  } else mount()
  return {
    isPending: () => !!client,
    destroy() {
      if (destroyed) return
      destroyed = true
      client?.destroy()
      client = undefined
      if (timeout !== undefined) clearTimeout(timeout)
      timeout = undefined
      if (frame !== undefined) cancelAnimationFrame(frame)
      frame = undefined
      if (child) __RemoveElement(parent, child)
      flush()
    },
  }
}
