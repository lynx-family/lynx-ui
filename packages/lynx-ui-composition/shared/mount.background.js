// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

// BTS entry shared by lazy and deferred mounts. The main context supplies
// layout measurements and real frame boundaries, never DOM references.
const page = LynxRuntime.bindPage()
page.onMessage('lynx-ui.mount', data => {
  const { id, revision, kind } = data
  const result = { id, revision }
  if (kind === 'visibility') {
    const { inner, outer, margin } = data
    // Before content mounts a placeholder may measure as a line. Test
    // that line as a point, while ignoring a completely hidden node.
    result.visible = (inner.width > 0 || inner.height > 0)
      && outer.width > 0 && outer.height > 0
      && inner.top < outer.top + outer.height + margin
      && inner.top + Math.max(1, inner.height) > outer.top - margin
      && inner.left < outer.left + outer.width + margin
      && inner.left + Math.max(1, inner.width) > outer.left - margin
  } else if (kind === 'frame' || kind === 'layout') {
    if (data.remaining > 0) {
      result.nextFrame = true
      result.remaining = data.remaining - 1
    } else result.visible = true
  } else return
  page.sendMessage('lynx-ui.commit', result)
})

// MTS may already be waiting for a request sent before registration.
page.sendMessage('lynx-ui.mount-ready', {})
