// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Tooltip/shared/base.css'
import { createButton } from '../../button/index.js'
import { bubbleMotion } from '../../examples/shared/bubble-motion.js'
import { disposeTogether } from '../../examples/shared/demo.js'
import { anchorSlot } from '../../popover/examples/shared/demo.js'
import { append, flush, setText, text, view } from '../../shared/elements.js'
import { canvas, example } from '../../shared/example.js'
import { createTooltip } from '../index.js'

example(root => {
  const card = canvas(root, 'rose')
  const label = text('action-label', 'Hide hint')
  const slot = anchorSlot()
  let visible = true
  function toggle() {
    visible = !visible
    setText(label, visible ? 'Hide hint' : 'Show hint')
    if (visible) {
      hint.show()
      animation.enter()
    } else animation.exit(hint.hide)
    flush()
  }
  append(card, text('title', 'Version history'), slot)
  const content = view(
    'tooltip-content',
    text('tooltip-text', 'Changes are saved for 30 days.'),
  )
  const animation = bubbleMotion(content, .8, { stiffness: 500, damping: 28 })
  const hint = createTooltip(slot, {
    trigger: view(
      'tooltip-trigger',
      createButton({ className: 'action', content: label, onClick: toggle }),
    ),
    content: view('ui-open', content),
    position: 'bottom',
    gap: 8,
    arrowClass: 'tooltip-arrow',
    arrowSize: 7,
  })
  animation.enter()
  return disposeTogether(hint, animation)
})
