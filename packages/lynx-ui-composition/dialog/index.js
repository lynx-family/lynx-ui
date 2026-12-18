// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { createOverlay } from '../overlay/index.js'
import { attributes, listen, variants } from '../shared/elements.js'
import { listenTrigger } from '../shared/press.js'

export function createDialog(parent, options) {
  const { content, contentClass, trigger, close } = options
  attributes(content, { flatten: false, 'accessibility-traits': 'dialog' })
  const dialog = createOverlay(parent, {
    duration: 200,
    ...options,
    render(phase, open) {
      variants(content, contentClass, { open, closed: !open })
      options.render?.(phase, open)
    },
  })
  const stop = []
  if (trigger) stop.push(listenTrigger(trigger, dialog.show))
  if (close) stop.push(listen(close, 'tap', dialog.hide))
  return {
    ...dialog,
    destroy() {
      stop.forEach(off => off())
      dialog.destroy()
    },
  }
}
