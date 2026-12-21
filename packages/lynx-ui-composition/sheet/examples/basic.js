// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Sheet/Basic/index.css'
import '../../../../apps/examples/Sheet/shared/TriggerButton/index.css'
import '../../../../apps/examples/Sheet/shared/ActionButton/index.css'
import { createButton } from '../../button/index.js'
import { append, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createSheet } from '../index.js'

example(root => {
  const trigger = createButton({
    className: 'trigger-button',
    content: text('trigger-button-text', 'Open Sheet'),
    onClick: () => sheet.open(),
  })
  append(root, text('title-text', 'Basic Sheet'), trigger)
  const close = createButton({
    className: 'action-button',
    content: text('action-button-text', 'Close'),
    onClick: () => sheet.close(),
  })
  const sheet = createSheet(root, {
    snapPoints: ['50%'],
    className: 'sheet-viewport',
    backdropClass: 'sheet-overlay',
    contentClass: 'sheet-content',
    content: view(
      'sheet-inner-content',
      view('sheet-handle'),
      view(
        'control-panel',
        text('header-text', 'Basic Sheet'),
        text(
          'info-text',
          'Simple uncontrolled sheet. Drag or tap backdrop to dismiss.',
        ),
        close,
      ),
    ),
  })
  return sheet
})
