// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { append, view } from './elements.js'

// Each example owns its page. Compositions can also be used on an existing page.
export function example(render) {
  globalThis.processData = data => data
  globalThis.updatePage = () => {}
  globalThis.updateGlobalProps = () => {}
  globalThis.renderPage = () => {
    const page = __CreatePage('0', 0)
    const root = view('demo-container lunaris-dark')
    append(page, root)
    render(root)
  }
}

export function canvas(root, gradient) {
  __SetClasses(root, 'demo-container lunaris-dark luna-gradient-' + gradient)

  const card = view('demo-canvas')
  append(root, card)
  return card
}
