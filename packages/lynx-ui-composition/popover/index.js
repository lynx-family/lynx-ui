// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { anchor } from '../shared/anchor.js'
import { listenTrigger } from '../shared/press.js'

export function createPopover(parent, options) {
  const popover = anchor(parent, {
    autoAdjust: 'shift',
    show: options.defaultShow ?? false,
    ...options,
  })
  let destroyed = false
  let trigger = options.trigger
  let stop = listenTrigger(trigger, popover.toggle)
  return {
    ...popover,
    update(changes) {
      if (destroyed) return
      if (changes.trigger && trigger !== changes.trigger) {
        stop()
        trigger = changes.trigger
        stop = listenTrigger(trigger, popover.toggle)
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
