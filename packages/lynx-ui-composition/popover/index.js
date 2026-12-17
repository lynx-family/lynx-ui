// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { anchor } from '../shared/anchor.js'
import { listen } from '../shared/elements.js'

export function createPopover(parent, options) {
  const popover = anchor(parent, {
    show: options.defaultShow ?? false,
    onOutsideClicked: () => popover.hide(),
    ...options,
  })
  let destroyed = false
  let trigger = options.trigger
  let stop = listen(trigger, 'tap', popover.toggle)
  return {
    ...popover,
    update(changes) {
      if (destroyed) return
      if (changes.trigger && trigger !== changes.trigger) {
        stop()
        trigger = changes.trigger
        stop = listen(trigger, 'tap', popover.toggle)
      }
      popover.update(changes)
    },
    destroy() {
      destroyed = true
      stop()
      popover.destroy()
    },
  }
}
