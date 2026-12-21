// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Toast/shared/base.css'
import '../../../../apps/examples/Toast/DraggableStaticBasic/index.css'
import { action } from '../../examples/shared/demo.js'
import { append, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createToast } from '../index.js'

example(root => {
  const holder = view('')
  const toast = createToast(holder, {
    className: 'toast-viewport lunaris-dark',
    content: view('toast-item', text('toast-message', 'Swipe up to dismiss')),
    duration: 200,
    draggable: true,
    swipeDirection: 'top',
    autoCloseDelay: 3000,
    onOpen: () => console.info('Toast Open.'),
    onClose: () => console.info('Toast Close.'),
  })
  append(
    root,
    action(
      'toast-trigger',
      'toast-trigger-text',
      'Show Toast',
      () => toast.show(),
    ),
    holder,
  )
  return toast
})
