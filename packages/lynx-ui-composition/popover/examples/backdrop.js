// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Popover/shared/OptionsMenu/index.css'
import '../../../../apps/examples/Popover/shared/EllipsisIcon/index.css'
import '../../../../apps/examples/Popover/shared/base.css'
import '../../../../apps/examples/Popover/Backdrop/index.css'
import { disposeTogether } from '../../shared/demo.js'
import { append, listen, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { anchorSlot, menuContent, openMenu } from '../demo.js'

example(root => {
  const slot = anchorSlot()
  append(root, slot)
  const backdrop = view('popover-backdrop ui-open')
  const menu = openMenu(
    slot,
    menuContent(
      'Moments persist. Actions are transient. Tap outside to close.',
      backdrop,
    ),
  )
  return disposeTogether(listen(backdrop, 'tap', menu.hide), menu)
})
