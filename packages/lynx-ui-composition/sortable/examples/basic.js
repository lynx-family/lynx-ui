// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Sortable/Basic/index.css'
import { createDemoData } from '../../../../apps/examples/Sortable/shared/data.ts'
import { append, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createSortable } from '../index.js'

example(root => {
  __SetInlineStyles(root, 'width:100%;height:100%')
  const list = createSortable({
    className: 'sortable-root lunaris-dark',
    data: createDemoData(),
    itemHeight: 64,
    renderItem({ dataItem: { id, tone } }) {
      const handle = view(
        'sortable-item-area',
        text('drag-here-text drag-here-text--' + tone, 'Drag Here'),
      )
      return {
        handle,
        element: view('sortable-item sortable-item--' + id, handle),
      }
    },
  })
  append(root, list.element)
  return list
})
