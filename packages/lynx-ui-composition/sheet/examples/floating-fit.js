// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Sheet/shared/ActionButton/index.css'
import '../../../../apps/examples/Sheet/shared/SnapButton/index.css'
import '../../../../apps/examples/Sheet/shared/TriggerButton/index.css'
import '../../../../apps/examples/Sheet/shared/base.css'
import '../../../../apps/examples/Sheet/shared/surfaces.css'
import '../../../../apps/examples/Sheet/FloatingFit/index.css'
import {
  insetBody,
  launch,
  surfaceAction,
  surfacePanel,
} from './shared/surface.js'
import { createButton } from '../../button/index.js'
import { replaceChildren } from '../../examples/shared/demo.js'
import { flush, setText, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  launch(
    root,
    'Just enough room',
    'A floating panel that fits its text inside a simulated right safe area.',
    'Review delivery',
    () => sheet.open(),
  )
  let details = false
  const label = text('surface-action-text', 'More detail')
  const title = text('surface-title', 'Delivery tomorrow')
  const summary = text(
    'surface-copy',
    'Your order will arrive between 9am and 6pm.',
  )
  const extra = text(
    'surface-copy',
    'We will send a notification when your delivery is nearby. You can leave instructions for the courier before it arrives.',
  )
  const controls = view(
    'surface-controls',
    surfaceAction('Expand', () => sheet.snapTo(1)),
    surfaceAction('Fit', () => sheet.snapTo(0)),
    createButton({
      className: 'surface-action',
      content: label,
      onClick() {
        details = !details
        setText(label, details ? 'Less detail' : 'More detail')
        replaceChildren(
          body.body,
          title,
          summary,
          details ? extra : null,
          controls,
        )
        flush()
      },
    }),
    surfaceAction('Done', () => sheet.close()),
  )
  const body = insetBody('surface-body', [title, summary, controls], {
    top: 64,
    right: 72,
  }, { nested: false })
  const sheet = surfacePanel(root, {
    body,
    snapPoints: ['fit', '100%'],
    frame: width => ({
      width: Math.min(480, width - 32),
      bottom: 8,
      radius: 24,
    }),
    nodes: [view('sheet-handle'), body.element],
  })
  sheet.open()
  return sheet
})
