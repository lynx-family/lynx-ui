// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Popover/shared/OptionsMenu/index.css'
import '../../../../apps/examples/Popover/shared/EllipsisIcon/index.css'
import '../../../../apps/examples/Popover/shared/base.css'
import '../../../../apps/examples/Popover/Backdrop/index.css'
import { anchorSlot, menuContent, openMenu } from './shared/demo.js'
import { disposeTogether } from '../../examples/shared/demo.js'
import { append, listen, styled, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  const slot = anchorSlot()
  append(root, slot)
  // Keep the backdrop below the panel, including on hosts where a fixed
  // element would paint over the content (lynx-ui issue #90).
  const backdrop = styled(
    view('popover-backdrop ui-open'),
    'position:absolute;top:-100vh;left:-100vw;width:300vw;height:300vh',
  )
  const menu = openMenu(
    slot,
    menuContent(
      'Moments persist. Actions are transient. Tap outside to close.',
      backdrop,
    ),
  )
  return disposeTogether(listen(backdrop, 'tap', menu.hide), menu)
})
