// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/ViewPager/shared/gradients.css'
import '../../../../apps/examples/ViewPager/AutoHeight/index.css'
import { selectIndicator } from './shared/demo.js'
import { stories } from '../../../../apps/examples/ViewPager/AutoHeight/data.ts'
import { createButton } from '../../button/index.js'
import { append, detail, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createViewPager } from '../index.js'

example(root => {
  __AddClass(root, 'luna-gradient-berry')
  let current = 0
  let ready = false
  const dots = stories.map((_, i) =>
    createButton({
      className: 'indicator',
      content: view('indicator-dot'),
      onClick: () => pager.scrollToPage(i),
      onActiveChange: () => {
        if (ready) selectIndicator(dots, current)
      },
    })
  )
  const pager = createViewPager({
    data: stories,
    className: 'view-pager',
    itemClassName: 'view-pager-item',
    onPageChange: e => {
      current = detail(e).index
      selectIndicator(dots, current)
    },
    renderItem: story =>
      view(
        'card',
        text('label', story.label),
        text('title', story.title),
        ...story.lines.map(line =>
          view('row', view('dot'), text('line', line))
        ),
      ),
  })
  ready = true
  append(root, pager.element, view('indicators', ...dots))
  selectIndicator(dots, 0)
  return pager
})
