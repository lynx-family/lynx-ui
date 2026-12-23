// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Dialog/Basic/index.css'
import { createButton } from '../../button/index.js'
import { append, text, view } from '../../shared/elements.js'

export function dialogParts(root) {
  const trigger = createButton({
    className: 'dialog-trigger',
    content: text('dialog-trigger-text', 'Show Dialog'),
  })
  const close = createButton({
    className: 'dialog-close',
    content: text('dialog-close-text', 'Proceed'),
  })
  append(root, trigger)
  const content = view(
    'dialog-content',
    view(
      'dialog-body',
      text('dialog-title', 'Step into the next phase'),
      text(
        'dialog-desc',
        'This action will shift your current state. Nothing drastic, just a subtle drift, like moonlight sliding across a quiet surface.',
      ),
    ),
    close,
  )
  return {
    trigger,
    close,
    content,
    show: true,
    duration: 200,
    className: 'dialog-viewport',
    contentClass: 'dialog-content',
    backdropClass: 'dialog-backdrop',
  }
}
