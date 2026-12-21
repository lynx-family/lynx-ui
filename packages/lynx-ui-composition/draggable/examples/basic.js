// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Draggable/Basic/index.css'
import { append, attributes, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createDraggable } from '../index.js'

example(root => {
  append(
    root,
    createDraggable({
      content: attributes(view('draggable'), { flatten: false }),
      resetOnEnd: true,
    }).element,
  )
})
