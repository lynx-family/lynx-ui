// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/ScrollCoordinator/shared/base.css'
import '../../../../apps/examples/ScrollCoordinator/ViewPagerList/index.css'
import { story, tabBar } from './shared/demo.js'
import { sections } from '../../../../apps/examples/ScrollCoordinator/ViewPagerList/data.ts'
import { disposeTogether } from '../../examples/shared/demo.js'
import { createList } from '../../list/index.js'
import {
  append,
  detail,
  flush,
  setText,
  text,
  view,
} from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createTabGroup } from '../../tab-group/index.js'
import { createViewPager } from '../../view-pager/index.js'
import { createScrollCoordinator } from '../index.js'

example(root => {
  const labels = sections.map(s => text('sc-tab-label', s.title))
  const status = text('sc-toolbar-status', '')
  let pinned = false, index = 0
  function update() {
    setText(
      status,
      sections[index].title + ' · ' + (pinned ? 'Pinned' : 'Explore'),
    )
    labels.forEach((label, i) =>
      __SetClasses(
        label,
        i === index ? 'sc-tab-label sc-selected' : 'sc-tab-label',
      )
    )
    flush()
  }
  const tabs = createTabGroup({
    className: 'sc-composed-tabs',
    tabsItemWrapperClass: 'sc-composed-tabs-items',
    itemClass: 'sc-tab',
    data: sections,
    renderItem: (_, i) => labels[i],
    indicator: view(
      'sc-composed-tabs-indicator',
      view('sc-composed-tabs-indicator-line'),
    ),
    onClickItem: i => pager.scrollToPage(i),
  })
  const lists = sections.map(section => {
    const list = createList({
      data: section.items,
      className: 'sc-list',
      getKey: item => item.id,
      renderItem: story,
      estimatedItemSize: 80,
    })
    __SetID(list.element, 'reading-room-' + section.id)
    return list
  })
  const pager = createViewPager({
    className: 'sc-pager',
    itemClassName: 'sc-pager-item',
    data: lists,
    renderItem: list => list.element,
    onPageChange(e) {
      index = detail(e).index
      tabs.select(index)
      update()
    },
  })
  const control = createScrollCoordinator({
    className: 'sc-coordinator',
    toolbar: view(
      'sc-toolbar',
      text('sc-toolbar-title', 'The reading room'),
      status,
    ),
    headers: view(
      'sc-cover',
      view('sc-hero', text('sc-hero-title', 'Reading room')),
    ),
    slot: view('sc-page', append(tabBar(), tabs.element), pager.element),
    onSticky() {
      pinned = true
      update()
    },
    onLeaveSticky() {
      pinned = false
      update()
    },
  })
  append(root, view('sc-frame', control.element))
  update()
  return disposeTogether(control, tabs, pager, ...lists)
})
