// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.
// cspell:words LYNXUISWIPAC

import '../../../../apps/examples/SwipeAction/WithScrollView/index.css'
import { disposeTogether } from '../../examples/shared/demo.js'
import { createScrollView } from '../../scroll-view/index.js'
import { append, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createSwipeAction } from '../index.js'

example(root => {
  __SetClasses(root, 'app-container lunaris-dark')
  const rows = [...'LYNXUISWIPAC'].map(id =>
    createSwipeAction({
      className: 'swipe-action',
      displayArea: view('display-area-container', view('display-area-content')),
      actionArea: view('action-area-container', view('action-area-content')),
      onAction: () => console.info('delete', id),
      onSwipeStart: () => console.info('start', id),
      onSwipeEnd: () => console.info('end', id),
    })
  )
  const scroll = createScrollView({
    enableNewArch: false,
    className: 'swipe-action-container',
    content: rows.map(row => row.element),
  })
  append(root, scroll.element)
  return disposeTogether(scroll, ...rows)
})
