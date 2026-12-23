// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Toast/Basic/index.css'
import { createButton } from '../../button/index.js'
import { append, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createToast } from '../index.js'

example(root => {
  const toast = createToast(root, {
    className: 'toast-viewport lunaris-dark',
    content: view('toast-item', text('toast-message', 'Toast is ready')),
    duration: 200,
    swipeDirection: 'top',
  })
  append(
    root,
    createButton({
      className: 'toast-trigger',
      content: text('toast-trigger-text', 'Show Toast'),
      onClick: toast.show,
    }),
  )
  return toast
})
