// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/ViewPager/shared/gradients.css'
import '../../../../apps/examples/ViewPager/Gallery/index.css'
import { selectIndicator } from './shared/demo.js'
import { destinations } from '../../../../apps/examples/ViewPager/Gallery/data.ts'
import { createButton } from '../../button/index.js'
import { replaceChildren } from '../../examples/shared/demo.js'
import {
  append,
  attributes,
  detail,
  text,
  view,
} from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createViewPager } from '../index.js'

example(root => {
  __AddClass(root, 'luna-gradient-berry')
  const dots = destinations.map(() => view('indicator'))
  const controls = view('controls')
  function select(index) {
    function step(name, delta) {
      const next = index + delta
      return createButton({
        className: 'control',
        content: text('control-label', name),
        disabled: !destinations[next],
        onClick: () => pager.scrollToPage(next),
      })
    }
    replaceChildren(controls, step('Previous', -1), step('Next', 1))
    selectIndicator(dots, index)
  }
  const pager = createViewPager({
    data: destinations,
    className: 'view-pager',
    itemClassName: 'view-pager-item',
    onPageChange: e => select(detail(e).index),
    renderItem: item =>
      attributes(
        view(
          'card',
          text('number', item.number),
          view(
            'copy',
            text('eyebrow', item.eyebrow),
            text('title', item.title),
          ),
        ),
        { 'accessibility-label': item.title },
      ),
  })
  append(root, pager.element, view('indicators', ...dots), controls)
  select(0)
  return pager
})
