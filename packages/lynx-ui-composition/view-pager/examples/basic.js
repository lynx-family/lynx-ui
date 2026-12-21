// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/ViewPager/Basic/index.css'
import { pages } from '../../../../apps/examples/ViewPager/Basic/data.ts'
import {
  append,
  detail,
  flush,
  setText,
  text,
  view,
} from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createViewPager } from '../index.js'

example(root => {
  __AddClass(root, 'luna-gradient-rose')
  const status = text('status', 'Page 1 of ' + pages.length)
  const pager = createViewPager({
    className: 'view-pager',
    itemClassName: 'view-pager-item',
    data: pages,
    renderItem: (page, i) =>
      view(
        i === pages.length - 1 ? 'page last-item' : 'page',
        text('title', page.title),
      ),
    onPageChange(event) {
      setText(
        status,
        'Page ' + (detail(event).index + 1) + ' of ' + pages.length,
      )
      flush()
    },
  })
  append(root, pager.element, status)
  return pager
})
