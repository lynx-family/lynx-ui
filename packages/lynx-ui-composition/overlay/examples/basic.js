// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { dialogParts } from '../../examples/shared/dialog-example.js'
import { listen, variants } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createOverlay } from '../index.js'

example(root => {
  const parts = dialogParts(root)
  const overlay = createOverlay(root, {
    ...parts,
    render(phase, open) {
      variants(parts.content, parts.contentClass, { open, closed: !open })
    },
  })
  const off = [
    listen(parts.trigger, 'tap', overlay.show),
    listen(parts.close, 'tap', overlay.hide),
  ]
  return {
    destroy() {
      off.forEach(stop => stop())
      overlay.destroy()
    },
  }
})
