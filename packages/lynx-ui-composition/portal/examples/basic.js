// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { disposeTogether } from '../../examples/shared/demo.js'
import { dialogParts } from '../../examples/shared/dialog-example.js'
import { flush, listen, styled, variants, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createPortal } from '../index.js'

example(root => {
  const parts = dialogParts(root)
  const backdrop = styled(
    view(parts.backdropClass + ' ui-open'),
    'position:absolute;top:0;left:0;width:100%;height:100%',
  )
  variants(parts.content, parts.contentClass, { open: true })
  // The page host sits outside the trigger's theme, so theme the panel too.
  const panel = view(parts.className + ' lunaris-dark', backdrop, parts.content)
  const portal = createPortal(panel)
  function show() {
    portal.mount()
    flush()
  }
  function hide() {
    portal.unmount()
    flush()
  }
  portal.mount()
  return disposeTogether(
    listen(parts.trigger, 'tap', show),
    listen(parts.close, 'tap', hide),
    listen(backdrop, 'tap', hide),
    portal,
  )
})
