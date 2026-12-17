// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { append, view } from './elements.js'

// Each example owns its page. Compositions can also be used on an existing page.
export function example(render) {
  bindPage(() => {
    const page = __CreatePage('0', 0)
    const root = view('demo-container lunaris-dark')
    append(page, root)
    const controller = render(root)
    return () => controller?.destroy?.()
  })
}

// The native host commits the initial tree when the render callback returns.
// Data and global-prop updates must preserve the host pipeline, even if empty.
export function bindPage(render) {
  let cleanup
  function mount() {
    cleanup?.()
    cleanup = render()
  }
  function commit(_, options) {
    LynxRuntime.flushElementTree(options)
  }
  LynxRuntime.onRenderPage(mount)
  LynxRuntime.onUpdateData(commit)
  LynxRuntime.onGlobalPropsChanged(commit)
  LynxRuntime.onReload((data, options) => {
    mount()
    commit(data, options)
  })
  LynxRuntime.onDestroy(() => cleanup?.())
}

export function canvas(root, gradient) {
  __SetClasses(root, 'demo-container lunaris-dark luna-gradient-' + gradient)

  const card = view('demo-canvas')
  append(root, card)
  return card
}
