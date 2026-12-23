// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Tooltip/shared/base.css'
import '../../../../apps/examples/Tooltip/Collision/index.css'
import { action, disposeTogether } from '../../examples/shared/demo.js'
import { anchorSlot } from '../../popover/examples/shared/demo.js'
import { append, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createTooltip } from '../index.js'

example(root => {
  __AddClass(root, 'luna-gradient-rose')
  const card = view('demo-canvas edge-canvas')
  append(root, card)
  const hints = ['Shift on', 'Shift off'].map((label, index) => {
    const slot = anchorSlot()
    append(card, slot)
    const trigger = view(
      'tooltip-trigger',
      action(
        'action',
        'action-label',
        label,
        () => hints.forEach((hint, i) => hint.update({ show: i === index })),
      ),
    )
    return createTooltip(slot, {
      trigger,
      content: view(
        'ui-open',
        view(
          'tooltip-content edge-tooltip',
          text('tooltip-text', 'Your file is available offline.'),
        ),
      ),
      show: index === 0,
      fixed: index === 0,
      position: 'bottom',
      gap: 8,
      arrowClass: 'tooltip-arrow',
      arrowSize: 7,
    })
  })
  return disposeTogether(...hints)
})
