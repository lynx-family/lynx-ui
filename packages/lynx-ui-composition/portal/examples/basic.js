// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import './basic.css'
import { action } from '../../examples/shared/demo.js'
import { append, flush, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createPortal } from '../index.js'

example(root => {
  const first = view('container-a', text('label', 'A'))
  const second = view('container-b', text('label', 'B'))
  const popup = view(
    'popup',
    text('message', 'Changes saved'),
    action('dismiss', 'dismiss-text', 'Dismiss', () => {
      portal.unmount()
      flush()
    }),
  )
  function target(label, container) {
    return action('target', 'target-text', label, () => {
      portal.mount(container)
      flush()
    })
  }
  const portal = createPortal(popup, first)
  append(
    root,
    text('title', 'Portal'),
    text('description', 'Choose where to show the same popup.'),
    view(
      'controls',
      target('Container A', first),
      target('Container B', second),
    ),
    first,
    second,
  )
  return portal
})
