// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

let nextId = 0

// Only the latest request can commit. Each frame has its own revision so a
// duplicate reply cannot advance a multi-frame delay twice.
export function mountClient(kind, commit) {
  const id = kind + '-' + ++nextId
  let revision = 0
  let pending
  let acknowledged = false
  let retry
  let frame
  let disposed = false
  function cancel() {
    pending = undefined
    if (retry !== undefined) clearTimeout(retry)
    retry = undefined
    if (frame !== undefined) cancelAnimationFrame(frame)
    frame = undefined
  }
  function request(input) {
    if (disposed) return
    cancel()
    const message = { id, revision: ++revision, ...input }
    pending = message
    // A page can render before the BTS listener is installed. Back off while
    // waiting for the first acknowledgement, without delaying the fast path.
    function send(delay) {
      if (pending !== message || LynxRuntime.isDestroyed()) return
      LynxRuntime.sendMessage('lynx-ui.mount', message)
      if (!acknowledged && pending === message && delay <= 2400) {
        retry = setTimeout(() => send(delay * 2), delay)
      }
    }
    send(150)
  }
  function receive(data) {
    if (!pending || data.id !== id || data.revision !== pending.revision) return
    acknowledged = true
    cancel()
    if (data.nextFrame) {
      frame = requestAnimationFrame(() => {
        frame = undefined
        request({ kind: 'frame', remaining: data.remaining })
      })
    } else {
      commit(data.visible)
    }
  }
  const off = LynxRuntime.onMessage('lynx-ui.commit', receive)
  const ready = LynxRuntime.onMessage('lynx-ui.mount-ready', () => {
    if (pending) LynxRuntime.sendMessage('lynx-ui.mount', pending)
  })
  function destroy() {
    if (disposed) return
    disposed = true
    cancel()
    ready()
    off()
    release()
  }
  const release = LynxRuntime.onDestroy(destroy)
  return { request, cancel, destroy }
}
