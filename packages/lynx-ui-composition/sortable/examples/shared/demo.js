// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { createDemoData } from '../../../../../apps/examples/Sortable/shared/data.ts'
import { action } from '../../../examples/shared/demo.js'
import { append, text, view } from '../../../shared/elements.js'
import { createSortable } from '../../index.js'

export function scrollButtons(scroll) {
  const move = offset =>
    __InvokeUIMethod(scroll.element, 'scrollBy', { offset }, () => {})
  return view(
    'scroll-controls',
    action(
      'scroll-control-button',
      'scroll-control-label',
      'Scroll Up',
      () => move(-160),
    ),
    action(
      'scroll-control-button scroll-control-button--primary',
      'scroll-control-label',
      'Scroll Down',
      () => move(160),
    ),
  )
}
export function info(title, description) {
  return view(
    'scroll-boundary-info',
    text('scroll-boundary-info-title', title),
    text('scroll-boundary-info-description', description),
  )
}
export function sortableRows(scroll, { count, short = false, locked }) {
  const sort = createSortable({
    data: createDemoData(count),
    className: short
      ? 'sortable-root short-sortable-root'
      : 'sortable-root scrollable-boundary-root',
    scrollableStickyUpperOffset: 12,
    scrollableStickyLowerOffset: 12,
    scrollElement: () => scroll.element,
    onDragChange: active => scroll.setEnabled(!active),
    renderItem({ dataItem: { tone, id } }, index) {
      const disabled = locked?.has(id) ?? false
      const title = (short ? 'Row ' : 'Option ') + (index + 1)
      let subtitle = 'Drag near the edge'
      if (disabled) subtitle = 'Locked in this position'
      else if (locked) subtitle = 'Drag to reorder around locked rows'
      else if (short) subtitle = 'Drag within this short scroll area'
      const copy = view(
        'sortable-item-content',
        text('sortable-item-title drag-here-text--' + tone, title),
        text(
          'sortable-item-subtitle sortable-item-subtitle--' + tone,
          subtitle,
        ),
      )
      const handle = view(
        'sortable-item-area' + (disabled ? ' sortable-item-area--locked' : ''),
        text(
          'drag-here-text drag-here-text--' + (disabled ? 'locked' : tone),
          disabled ? 'Locked' : 'Drag Here',
        ),
      )
      const surface = view(
        'sortable-item-surface sortable-item--' + index % 6
          + (disabled ? ' sortable-item-surface--locked' : ''),
        copy,
        handle,
      )
      return { element: view('sortable-item', surface), handle, disabled }
    },
  })
  append(scroll.element, sort.element)
  return sort
}
