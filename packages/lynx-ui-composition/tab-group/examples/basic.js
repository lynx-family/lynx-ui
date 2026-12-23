// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/TabGroup/Basic/index.css'
import { tabs } from '../../../../apps/examples/TabGroup/Basic/data.ts'
import { append, setText, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createTabGroup } from '../index.js'

example(root => {
  const title = text('content-title', tabs[0].label)
  const desc = text('content-description', tabs[0].description)
  const panel = view(
    'content ' + tabs[0].contentVariant,
    view('content-copy', title, desc),
  )
  const labels = tabs.map((tab, i) =>
    text(i === 0 ? 'tab-label selected' : 'tab-label', tab.label)
  )
  const group = createTabGroup({
    data: tabs,
    className: 'tabs',
    itemClass: 'tab-item',
    renderItem: (_, i) => labels[i],
    indicator: view('indicator', view('indicator-line')),
    onTabChanged(i) {
      labels.forEach((node, index) =>
        __SetClasses(node, i === index ? 'tab-label selected' : 'tab-label')
      )
      setText(title, tabs[i].label)
      setText(desc, tabs[i].description)
      __SetClasses(panel, 'content ' + tabs[i].contentVariant)
    },
  })
  append(root, group.element, view('content-panel', panel))
  return group
})
