// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { styled, text, view } from '../../../shared/elements.js'
import { createPopover } from '../../index.js'

export function anchorSlot() {
  return styled(
    view(''),
    'width:fit-content;height:fit-content;overflow:visible',
  )
}
export function ellipsis() {
  return view(
    'popover-trigger',
    styled(
      view('ellipsis-icon-md'),
      'clip-path:path("M5 10C3.9 10 3 10.9 3 12C3 13.1 3.9 14 5 14C6.1 14 7 13.1 7 12C7 10.9 6.1 10 5 10ZM19 10C17.9 10 17 10.9 17 12C17 13.1 17.9 14 19 14C20.1 14 21 13.1 21 12C21 10.9 20.1 10 19 10ZM12 10C10.9 10 10 10.9 10 12C10 13.1 10.9 14 12 14C13.1 14 14 13.1 14 12C14 10.9 13.1 10 12 10Z")',
    ),
  )
}
export function optionsMenu(
  description = 'Moments persist. Actions are transient. Tap to close.',
) {
  const row = (label, value) =>
    view(
      'options-menu-row',
      text('options-menu-row-label', label),
      value ? text('options-menu-row-value', value) : null,
    )
  return view(
    'options-menu-panel',
    text('options-menu-title', 'Narrative Options'),
    text('options-menu-desc', description),
    view('options-menu-divider'),
    view(
      'options-menu-section',
      text('options-menu-section-title', 'ACTIONS'),
      row('Capture'),
      row('Reflect'),
      row('Archive'),
    ),
    view(
      'options-menu-section',
      text('options-menu-section-title', 'SETTINGS'),
      row('Notifications', 'On'),
      row('Reminders', 'Daily'),
    ),
  )
}
export function menuContent(description, backdrop) {
  const positioner = view(
    'popover-positioner ui-open',
    backdrop,
    view('popover-content', optionsMenu(description)),
  )
  if (backdrop) __AddInlineStyle(positioner, 'overflow', 'visible')
  return positioner
}
export function openMenu(holder, content, options = {}) {
  const popover = createPopover(holder, {
    trigger: ellipsis(),
    content,
    position: 'bottom',
    gap: 12,
    fixed: true,
    show: true,
    onOutsideClicked: () => popover.hide(),
    onTooltipClicked: () => popover.hide(),
    ...options,
  })
  return popover
}
