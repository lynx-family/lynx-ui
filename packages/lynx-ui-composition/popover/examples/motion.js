// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Popover/shared/base.css'
import '../../../../apps/examples/Popover/Motion/index.css'
import { anchorSlot } from './shared/demo.js'
import { bubbleMotion } from '../../examples/shared/bubble-motion.js'
import { disposeTogether } from '../../examples/shared/demo.js'
import { append, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createPopover } from '../index.js'

example(root => {
  const holder = anchorSlot()
  append(root, holder)
  const body = view(
    'motion-content',
    text('motion-text', 'A little more detail.'),
  )
  const animation = bubbleMotion(body, .6, { stiffness: 600, damping: 36 })
  const trigger = view('popover-trigger', text('popover-trigger-text', '?'))
  const popup = createPopover(holder, {
    trigger,
    content: view('motion-positioner ui-open', body),
    position: 'top',
    gap: 8,
    arrowSize: 8,
    arrowColor: 'var(--canvas)',
    onOpen: animation.enter,
    onOutsideClicked: () => animation.exit(popup.hide),
    onTooltipClicked: () => animation.exit(popup.hide),
  })
  return disposeTogether(popup, animation)
})
