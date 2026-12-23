// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Sheet/shared/ActionButton/index.css'
import '../../../../apps/examples/Sheet/shared/SnapButton/index.css'
import '../../../../apps/examples/Sheet/shared/TriggerButton/index.css'
import '../../../../apps/examples/Sheet/shared/base.css'
import '../../../../apps/examples/Sheet/Controlled/index.css'
import { closeButton, panel, snap } from './shared/demo.js'
import { createButton } from '../../button/index.js'
import { append, flush, setText, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  const status = text('subtitle-text', 'show: false')
  const title = 'Open (setShow(true))'
  const label = text('trigger-button-text', title)
  function update(show) {
    setText(status, 'show: ' + show)
    setText(label, show ? 'Opened' : title)
    flush()
  }
  function toggle(show) {
    update(show)
    if (show) sheet.open()
    else sheet.close()
  }
  append(
    root,
    text('title-text', 'Controlled Sheet'),
    status,
    createButton({
      className: 'trigger-button',
      content: label,
      onClick: () => toggle(!sheet.isOpen()),
    }),
  )
  const sheet = panel(root, {
    snapPoints: ['40%', '80%'],
    snapAnimation: { type: 'spring', stiffness: 300, damping: 25 },
    onClose: () => update(false),
    nodes: [
      view('sheet-handle'),
      view(
        'control-panel',
        text('header-text', 'Controlled Sheet'),
        text(
          'info-text',
          'The parent component manages the `show` state. Backdrop taps and gestures trigger `onShowChange`.',
        ),
        view(
          'button-group',
          snap('Snap to 40%', () => sheet.snapTo(0)),
          snap('Snap to 80%', () => sheet.snapTo(1)),
        ),
        closeButton('Close (setShow(false))', () => toggle(false)),
      ),
    ],
  })
  return sheet
})
