// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/ViewPager/Showcase/index.css'
import { followHeight } from './shared/demo.js'
import { pages } from '../../../../apps/examples/ViewPager/Showcase/data.ts'
import { append, styled, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createViewPager } from '../index.js'

example(root => {
  const pager = createViewPager({
    data: pages,
    className: 'view-pager',
    itemClassName: 'view-pager-item',
    renderItem: page =>
      styled(
        view(
          'card',
          text('letter', page.letter),
          view(
            'caption',
            text('caption-title', 'ViewPager'),
            text('caption-meta', '@lynx-js/lynx-ui'),
          ),
        ),
        'height:' + page.cardHeight + 'px',
      ),
  })
  append(root, pager.element)
  return followHeight(
    pager,
    'showcase-pager',
    pages.map(page => page.pagerHeight),
  )
})
