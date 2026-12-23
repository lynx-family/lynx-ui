// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Sortable/shared/base.css'
import '../../../../apps/examples/Sortable/shared/palette.css'
import '../../../../apps/examples/Sortable/shared/scroll-boundary.css'
import '../../../../apps/examples/Sortable/ShortScrollView/index.css'
import { info, scrollButtons, sortableRows } from './shared/demo.js'
import { disposeTogether } from '../../examples/shared/demo.js'
import { createScrollView } from '../../scroll-view/index.js'
import { append } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  const scroll = createScrollView({
    enableNewArch: false,
    className: 'short-scroll-view',
  })
  const sort = sortableRows(scroll, { count: 18, short: true })
  __SetID(scroll.element, 'shortSortableScrollView')
  __SetID(sort.element, 'shortSortableRoot')
  append(
    root,
    info(
      'Above the Scroll Boundary',
      'This panel sits outside the sortable scroll area below.',
    ),
    scrollButtons(scroll),
    scroll.element,
    info(
      'Below the Scroll Boundary',
      'Dragging near this panel should not trigger sortable auto-scroll.',
    ),
  )
  return disposeTogether(sort, scroll)
})
