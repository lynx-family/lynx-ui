// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Popover/shared/OptionsMenu/index.css'
import '../../../../apps/examples/Popover/shared/EllipsisIcon/index.css'
import '../../../../apps/examples/Popover/shared/base.css'
import '../../../../apps/examples/Popover/ExtraAnchor/index.css'
import { anchorSlot, ellipsis, menuContent } from './shared/demo.js'
import { append, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createPopover } from '../index.js'

example(root => {
  const slot = anchorSlot()
  __AddInlineStyle(slot, 'align-self', 'flex-start')
  const trigger = ellipsis()
  append(root, trigger, slot)
  return createPopover(slot, {
    defaultShow: true,
    trigger,
    anchor: view('popover-anchor', text('popover-anchor-text', 'Anchor')),
    position: 'bottom',
    alignment: 'start',
    fixed: true,
    gap: 12,
    arrowSize: 0,
    content: menuContent(
      'Only the trigger dismisses this popover. Tapping the anchor or content has no effect.',
    ),
  })
})
