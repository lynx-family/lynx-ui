// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Draggable/WithArea/index.css'
import { append, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createDraggable } from '../index.js'

example(root => {
  __SetClasses(root, 'container lunaris-dark')
  const handle = view(
    'draggable-area',
    text('draggable-area-text', 'Drag Here'),
  )
  const drag = createDraggable({
    className: 'draggable-root',
    resetOnEnd: true,
    content: handle,
    handle,
  })
  append(root, drag.element)
  return drag
})
