// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

let nextId = 0

// Keep native nodes and callbacks on MTS. Each revision invalidates earlier
// measurements and frame requests, including replies in flight during teardown.
export function mountClient(kind, commit) {
  const id = kind + '-' + ++nextId
  let revision = 0
  let frame
  let disposed = false
  function send(input) {
    if (!LynxRuntime.isDestroyed()) {
      LynxRuntime.sendMessage('lynx-ui.mount', { id, revision, ...input })
    }
  }
  function receive(data) {
    if (disposed || data.id !== id || data.revision !== revision) return
    if (data.nextFrame) {
      frame = requestAnimationFrame(() => {
        frame = undefined
        if (!disposed) send({ kind: 'frame', remaining: data.remaining })
      })
    } else {
      commit(data.visible)
    }
  }
  const off = LynxRuntime.onMessage('lynx-ui.commit', receive)
  function destroy() {
    if (disposed) return
    disposed = true
    if (frame !== undefined) cancelAnimationFrame(frame)
    off()
    release()
  }
  const release = LynxRuntime.onDestroy(destroy)
  return {
    request(input) {
      if (disposed) return
      revision++
      send(input)
    },
    destroy,
  }
}
