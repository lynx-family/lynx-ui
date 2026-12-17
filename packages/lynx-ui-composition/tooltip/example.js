// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../apps/examples/Tooltip/shared/base.css'
import { createButton } from '../button/index.js'
import { append, styled, text, view } from '../shared/elements.js'
import { canvas, example } from '../shared/example.js'

import { createTooltip } from './index.js'

example(root => {
  const card = canvas(root, 'rose')
  append(card, text('title', 'Profile visibility'))
  const tip = createTooltip(card, {
    trigger: createButton({
      className: 'action',
      content: text('action-label', 'Who can see this?'),
      onClick: () => tip.toggle(),
    }),
    content: styled(
      view('tooltip-content', text('tooltip-text', 'Only you can see this.')),
      'display:flex;flex-direction:column',
    ),
    gap: 8,
    arrowSize: 7,
    arrowClass: 'tooltip-arrow',
    onOutsideClicked: () => tip.hide(),
  })
})
