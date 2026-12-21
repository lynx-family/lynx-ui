// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/SwipeAction/Basic/index.css'
import { createButton } from '../../button/index.js'
import { append, setText, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createSwipeAction } from '../index.js'

example(root => {
  const label = text('button-text', 'Show actionArea')
  // The Basic demo's button tracks its own commands independently of swipes.
  let showAction = false
  const action = createSwipeAction({
    className: 'swipe-action',
    displayArea: view('display-area-container', view('display-area-content')),
    actionArea: view('action-area-container', view('action-area-content')),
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
        onClick() {
          showAction = !showAction
          setText(label, showAction ? 'Hide actionArea' : 'Show actionArea')
          if (showAction) action.showActionArea()
          else action.closeActionArea()
        },
      }),
    ),
  )
  return action
})
