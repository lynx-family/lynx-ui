// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/TabGroup/Panel/index.css'
import { tabStrip } from './shared/demo.js'
import { pages, tabs } from '../../../../apps/examples/TabGroup/Panel/data.ts'
import { disposeTogether } from '../../examples/shared/demo.js'
import { append, detail, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createViewPager } from '../../view-pager/index.js'

example(root => {
  let current = 0
  const group = tabStrip(tabs, {
    tabsItemWrapperClass: 'tab-row',
    onTabChanged(index) {
      if (index !== current) pager.scrollToPage(index)
    },
  })
  const pager = createViewPager({
    data: pages,
    className: 'view-pager',
    itemClassName: 'view-pager-item',
    onPageChange(e) {
      current = detail(e).index
      group.select(current)
    },
    renderItem: page =>
      view(
        page.className,
        view(
          'page-copy',
          text('page-title', 'TabGroup'),
          text('page-package', '@lynx-js/lynx-ui'),
        ),
      ),
  })
  __AddInlineStyle(pager.element, 'height', '100%')
  append(root, group.element, view('panel', pager.element))
  return disposeTogether(group, pager)
})
