// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/ViewPager/shared/gradients.css'
import '../../../../apps/examples/ViewPager/NestedList/index.css'
import { selectIndicator } from './shared/demo.js'
import { sections } from '../../../../apps/examples/ViewPager/NestedList/data.ts'
import { createButton } from '../../button/index.js'
import { disposeTogether } from '../../examples/shared/demo.js'
import { createList } from '../../list/index.js'
import { append, detail, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createViewPager } from '../index.js'

example(root => {
  __AddClass(root, 'luna-gradient-rose')
  let current = 0
  const tabs = sections.map((section, i) => {
    const label = text('tab-label', section.title)
    return createButton({
      className: 'tab',
      content: label,
      onClick: () => pager.scrollToPage(i),
      onActiveChange: () => {
        const node = __GetParent(label)
        if (node && i === current) __SetClasses(node, 'tab active')
      },
    })
  })
  const lists = sections.map(section => {
    const list = createList({
      className: 'list',
      data: section.items,
      bounces: true,
      getKey: item => item.id,
      renderItem: item => view('row', text('number', item.number)),
    })
    __SetID(list.element, 'view-pager-' + section.id + '-list')
    return list
  })
  const pager = createViewPager({
    data: lists,
    className: 'view-pager',
    itemClassName: 'view-pager-item',
    renderItem: list => list.element,
    onPageChange: e => {
      current = detail(e).index
      selectIndicator(tabs, current, 'tab')
    },
  })
  append(
    root,
    view(
      'header',
      text(
        'instruction',
        'Swipe horizontally between pages and vertically within each list.',
      ),
      view('tabs', ...tabs),
    ),
    pager.element,
  )
  selectIndicator(tabs, 0, 'tab')
  return disposeTogether(pager, ...lists)
})
