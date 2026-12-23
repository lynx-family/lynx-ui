// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/ScrollCoordinator/shared/base.css'
import { collectionPager, refreshLabel, storyList } from './shared/demo.js'
import { sections } from '../../../../apps/examples/ScrollCoordinator/shared/data.ts'
import { disposeTogether } from '../../examples/shared/demo.js'
import { setText, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  const pages = sections.map((section, index) => {
    const status = text('sc-caption', section + ' · updates: 0')
    const refresh = refreshLabel(section, count => {
      setText(status, section + ' · updates: ' + count)
      list.finishRefresh()
    })
    const list = storyList('refresh-page-list-' + index, true, refresh.options)
    const element = view(
      'sc-page',
      view('sc-page-status', status),
      view('sc-page-refresh', list.element),
    )
    return { element, ...disposeTogether(refresh, list) }
  })
  return collectionPager(root, 'Refresh per section', sections, pages, true)
})
