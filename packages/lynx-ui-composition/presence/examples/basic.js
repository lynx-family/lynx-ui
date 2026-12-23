// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { dialogParts } from '../../examples/shared/dialog-example.js'
import { listen, styled, variants, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createPresence } from '../index.js'

example(root => {
  const parts = dialogParts(root)
  const backdrop = styled(
    view(parts.backdropClass),
    'position:absolute;top:0;left:0;width:100%;height:100%',
  )
  const element = view(parts.className, backdrop, parts.content)
  const presence = createPresence(root, {
    element,
    duration: parts.duration,
    render(phase) {
      const open = phase === 'entering' || phase === 'entered'
      variants(parts.content, parts.contentClass, { open, closed: !open })
      variants(backdrop, parts.backdropClass, { open, closed: !open })
    },
  })
  const off = [
    listen(parts.trigger, 'tap', presence.show),
    listen(parts.close, 'tap', presence.hide),
    listen(backdrop, 'tap', presence.hide),
  ]
  presence.show()
  return {
    destroy() {
      off.forEach(stop => stop())
      presence.destroy()
    },
  }
})
