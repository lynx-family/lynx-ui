// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Sortable/shared/base.css'
import '../../../../apps/examples/Sortable/shared/palette.css'
import '../../../../apps/examples/Sortable/WithScrollView/index.css'
import { createDemoData } from '../../../../apps/examples/Sortable/shared/data.ts'
import { disposeTogether } from '../../examples/shared/demo.js'
import { createScrollView } from '../../scroll-view/index.js'
import { append, styled, text, view } from '../../shared/elements.js'
import { bindPage } from '../../shared/example.js'
import { createSortable } from '../index.js'

bindPage(() => {
  const root = __CreatePage('0', 0)

  const scroll = createScrollView({
    enableNewArch: false,
    className: 'scroll-view lunaris-dark luna-gradient-berry',
  })
  __SetID(scroll.element, 'sortableScrollView')

  const sort = createSortable({
    data: createDemoData(),
    scrollElement: () => scroll.element,
    onDragChange: active => scroll.setEnabled(!active),
    renderItem({ dataItem: { id, tone } }) {
      const handle = view(
        'sortable-item-area',
        text('drag-here-text drag-here-text--' + tone, 'Drag Here'),
      )
      return {
        element: view('sortable-item sortable-item--' + id, handle),
        handle,
      }
    },
  })
  styled(sort.element, 'width:100%;display:flex;flex-direction:column')

  const container = styled(view('sortable-root', sort.element), 'z-index:0')
  __SetID(container, 'sortableRoot')
  append(scroll.element, container)
  append(root, scroll.element)
  return disposeTogether(scroll, sort).destroy
})
