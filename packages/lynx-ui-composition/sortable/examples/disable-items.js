// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Sortable/shared/base.css'
import '../../../../apps/examples/Sortable/shared/palette.css'
import '../../../../apps/examples/Sortable/shared/scroll-boundary.css'
import '../../../../apps/examples/Sortable/DisableItems/index.css'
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
  const sort = sortableRows(scroll, {
    count: 18,
    short: true,
    locked: new Set(['0', '5', '7', '10', '11']),
  })
  __SetID(scroll.element, 'disableItemsScrollView')
  __SetID(sort.element, 'disableItemsSortableRoot')
  append(
    root,
    info(
      'Locked Items',
      'Rows 1, 6, 8, 11, and 12 stay fixed while unlocked rows move around them.',
    ),
    scrollButtons(scroll),
    scroll.element,
    info(
      'Sorting Behavior',
      'Drag an unlocked row across a locked row. The locked row stays in place while unlocked rows reorder around it.',
    ),
  )
  return disposeTogether(sort, scroll)
})
