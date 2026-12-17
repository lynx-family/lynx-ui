// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { createPresence } from '../presence/index.js'
import { append, listen, styled, variants, view } from '../shared/elements.js'

export function createOverlay(parent, options) {
  const {
    content,
    className,
    backdropClass,
    level = 1,
    clickToClose = true,
    render,
  } = options
  const backdropStyle = 'position:absolute;top:0;left:0;width:100%;height:100%'
  const backdrop = styled(view(backdropClass), backdropStyle)
  function setBackdropOpacity(value) {
    styled(backdrop, backdropStyle + ';opacity:' + value)
  }
  const element = view(className, backdrop)
  append(element, content)
  const controller = createPresence(parent, {
    ...options,
    element,
    render(phase) {
      const open = phase === 'entering' || phase === 'entered'
      styled(
        element,
        'position:fixed;top:0;left:0;width:100%;height:100%;z-index:' + level
          + ';' + (options.viewportStyle ?? '') + ';visibility:'
          + (phase === 'left' ? 'hidden' : 'visible'),
      )
      variants(backdrop, backdropClass, { open, closed: !open })
      render?.(phase, open, setBackdropOpacity)
    },
  })
  const stop = listen(backdrop, 'tap', () => {
    if (clickToClose) controller.hide()
    options.onBackdropClick?.()
  })
  if (options.show ?? options.defaultShow) controller.show()
  return {
    ...controller,
    backdrop,
    destroy() {
      stop()
      controller.destroy()
    },
  }
}
