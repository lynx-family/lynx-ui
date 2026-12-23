// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Sortable/shared/base.css'
import '../../../../apps/examples/Sortable/shared/palette.css'
import '../../../../apps/examples/Sortable/shared/scroll-boundary.css'
import '../../../../apps/examples/Sortable/ScrollableBoundary/index.css'
import { scrollButtons, sortableRows } from './shared/demo.js'
import { disposeTogether } from '../../examples/shared/demo.js'
import { createScrollView } from '../../scroll-view/index.js'
import { append } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  const scroll = createScrollView({
    enableNewArch: false,
    className: 'scroll-view',
  })
  const sort = sortableRows(scroll, { count: 16 })
  __SetID(scroll.element, 'sortableScrollableBoundary')
  __SetID(sort.element, 'sortableRoot')
  append(root, scrollButtons(scroll), scroll.element)
  return disposeTogether(sort, scroll)
})
