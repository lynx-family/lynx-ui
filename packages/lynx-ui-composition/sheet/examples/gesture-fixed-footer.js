// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Sheet/shared/ActionButton/index.css'
import '../../../../apps/examples/Sheet/shared/SnapButton/index.css'
import '../../../../apps/examples/Sheet/shared/TriggerButton/index.css'
import '../../../../apps/examples/Sheet/shared/base.css'
import '../../../../apps/examples/Sheet/GestureFixedFooter/index.css'
import { disposeTogether } from '../../shared/demo.js'
import {
  append,
  detail,
  flush,
  listen,
  styled,
  text,
  view,
} from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import {
  closeButton,
  gestureControls,
  panel,
  scrollArea,
  trigger,
} from '../demo.js'

example(root => {
  append(
    root,
    text('title-text', 'Gesture Sheet + Fixed Footer'),
    text(
      'subtitle-text',
      'Fixed actions follow the sheet through snapping and dismissal.',
    ),
    trigger('Choose a payment method', () => sheet.open()),
  )
  const scroll = scrollArea(
    'payment-methods',
    Array.from({ length: 12 }, (_, i) =>
      view(
        'payment-method',
        view('payment-icon'),
        view(
          'payment-copy',
          text('payment-title', 'Payment method ' + (i + 1)),
          text('payment-detail', '•••• ' + (1000 + i)),
        ),
      )),
  )
  __SetAttribute(scroll.element, 'event-through', false)
  const footer = view(
    'fixed-actions',
    closeButton('Continue', () => sheet.close()),
  )
  const sheet = panel(root, {
    scroll,
    snapPoints: ['55%', '90%'],
    contentClass: 'sheet-content payment-sheet',
    innerClass: 'payment-layout',
    nodes: [
      view('sheet-handle payment-handle'),
      view(
        'payment-heading',
        text('payment-heading-title', 'Payment methods'),
        text('payment-heading-copy', 'Only this middle region scrolls.'),
      ),
      gestureControls(
        '55%',
        i => sheet.snapTo(i),
        1,
        'gesture-controls payment-controls',
      ),
      scroll.element,
      footer,
    ],
  })
  let last
  return disposeTogether(
    sheet,
    listen(footer, 'layoutchange', event => {
      const { height } = detail(event)
      if (last === height) return
      last = height
      styled(scroll.element, 'margin-bottom:' + height + 'px')
      flush()
    }),
  )
})
