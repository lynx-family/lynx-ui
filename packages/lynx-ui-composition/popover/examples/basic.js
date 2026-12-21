// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Popover/Basic/index.css'
import '../../../../apps/examples/Popover/shared/OptionsMenu/index.css'
import '../../../../apps/examples/Popover/shared/EllipsisIcon/index.css'
import { createButton } from '../../button/index.js'
import { styled, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createPopover } from '../index.js'

function section(title, rows) {
  return view(
    'options-menu-section',
    text('options-menu-section-title', title),
    ...rows.map(([label, value]) =>
      view(
        'options-menu-row',
        text('options-menu-row-label', label),
        value ? text('options-menu-row-value', value) : null,
      )
    ),
  )
}

example(root => {
  const panel = view(
    'options-menu-panel',
    text('options-menu-title', 'Narrative Options'),
    text(
      'options-menu-desc',
      'Moments persist. Actions are transient. Tap to close.',
    ),
    view('options-menu-divider'),
    section('ACTIONS', [['Capture'], ['Reflect'], ['Archive']]),
    section('SETTINGS', [['Notifications', 'On'], ['Reminders', 'Daily']]),
  )
  const icon = styled(
    view('ellipsis-icon-md'),
    'clip-path:path("M3 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M10 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M17 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0")',
  )
  const popover = createPopover(root, {
    defaultShow: true,
    gap: 12,
    trigger: createButton({
      className: 'popover-trigger',
      content: icon,
      label: 'Options',
    }),
    content: view('popover-positioner ui-open', view('popover-content', panel)),
    onTooltipClicked: () => popover.hide(),
  })
  return popover
})
