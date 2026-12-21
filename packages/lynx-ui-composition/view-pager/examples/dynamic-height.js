// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/ViewPager/shared/gradients.css'
import '../../../../apps/examples/ViewPager/DynamicHeight/index.css'
import { followHeight } from './shared/demo.js'
import { pages } from '../../../../apps/examples/ViewPager/DynamicHeight/data.ts'
import { append, styled, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createViewPager } from '../index.js'

example(root => {
  __AddClass(root, 'luna-gradient-afterglow')
  const pager = createViewPager({
    data: pages,
    className: 'view-pager',
    itemClassName: 'view-pager-item',
    renderItem: (page, index) =>
      styled(
        view(
          'card',
          text('number', '0' + (index + 1)),
          text('height', page.height + 'px'),
        ),
        'height:' + page.height + 'px',
      ),
  })
  append(root, pager.element)
  return followHeight(
    pager,
    'dynamic-height-pager',
    pages.map(page => page.height),
  )
})
