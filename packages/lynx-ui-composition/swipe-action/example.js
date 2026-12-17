// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../apps/examples/SwipeAction/Basic/index.css'
import { createButton } from '../button/index.js'
import { append, setText, text, view } from '../shared/elements.js'
import { example } from '../shared/example.js'

import { createSwipeAction } from './index.js'

example(root => {
  const label = text('button-text', 'Show actionArea')
  const action = createSwipeAction({
    className: 'swipe-action',
    displayArea: view('display-area-container', view('display-area-content')),
    actionArea: view('action-area-container', view('action-area-content')),
    onChange: open =>
      setText(label, open ? 'Hide actionArea' : 'Show actionArea'),
    onAction: () => console.info('delete', 'SwipeAction'),
  })
  append(
    root,
    view('swipe-action-container', action.element),
    view(
      'button-container',
      createButton({
        className: 'button',
        content: label,
        onClick: action.toggle,
      }),
    ),
  )
})
