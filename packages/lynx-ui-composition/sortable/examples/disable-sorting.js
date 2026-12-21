// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Sortable/shared/base.css'
import '../../../../apps/examples/Sortable/shared/palette.css'
import '../../../../apps/examples/Sortable/DisableSorting/index.css'
import { createDemoData } from '../../../../apps/examples/Sortable/shared/data.ts'
import { append, styled, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createSortable } from '../index.js'

example(root => {
  __SetClasses(root, 'sortable-root lunaris-dark')

  const sort = createSortable({
    data: createDemoData(),
    renderItem({ dataItem: { id, tone } }) {
      const label = text('drag-here-text drag-here-text--' + tone, id)
      return {
        element: view('sortable-item sortable-item--' + id, label),
        disabled: true,
      }
    },
  })
  styled(sort.element, 'width:100%;display:flex;flex-direction:column')
  __SetID(root, 'sortableContainer')
  append(root, sort.element)
  return sort
})
