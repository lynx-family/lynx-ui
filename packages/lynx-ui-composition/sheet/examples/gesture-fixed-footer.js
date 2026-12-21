// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Sheet/shared/ActionButton/index.css'
import '../../../../apps/examples/Sheet/shared/SnapButton/index.css'
import '../../../../apps/examples/Sheet/shared/TriggerButton/index.css'
import '../../../../apps/examples/Sheet/shared/base.css'
import '../../../../apps/examples/Sheet/GestureFixedFooter/index.css'
import {
  closeButton,
  gestureControls,
  panel,
  scrollArea,
  trigger,
} from './shared/demo.js'
import { disposeTogether } from '../../examples/shared/demo.js'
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
  // Move a separate native layer so the border stays with the button on iOS.
  const footerLayer = view('', footer)
  __SetAttribute(footerLayer, 'flatten', false)
  __SetAttribute(footerLayer, 'implicit-animation', false)
  let footerHeight
  let visible = 0
  function positionFooter() {
    const top = footerHeight == null
      ? '100vh'
      : Math.max(0, visible - footerHeight) + 'px'
    styled(
      footerLayer,
      'position:absolute;left:0;top:0;width:100%;transition:none;transform:translateY('
        + top
        + ')',
    )
  }
  const sheet = panel(root, {
    onVisibleSize(size) {
      visible = size
      positionFooter()
    },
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
      footerLayer,
    ],
  })
  return disposeTogether(
    sheet,
    listen(footer, 'layoutchange', event => {
      const { height } = detail(event)
      if (footerHeight === height) return
      footerHeight = height
      positionFooter()
      styled(scroll.element, 'margin-bottom:' + height + 'px')
      flush()
    }),
  )
})
