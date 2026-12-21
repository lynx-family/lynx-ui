// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Popover/shared/OptionsMenu/index.css'
import '../../../../apps/examples/Popover/shared/EllipsisIcon/index.css'
import '../../../../apps/examples/Popover/shared/base.css'
import '../../../../apps/examples/Popover/OffsetAdjustment/index.css'
import { anchorSlot, menuContent, openMenu } from './shared/demo.js'
import { append } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  const slot = anchorSlot()
  append(root, slot)
  return openMenu(slot, menuContent(), { crossAxisOffset: 40 })
})
