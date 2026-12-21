// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.
// cspell:words headeroffset scrollchild

import { stories } from '../../../../../apps/examples/ScrollCoordinator/shared/data.ts'
import { createButton } from '../../../button/index.js'
import { action, disposeTogether } from '../../../examples/shared/demo.js'
import { createList } from '../../../list/index.js'
import {
  append,
  attributes,
  detail,
  flush,
  listen,
  pageId,
  setText,
  styled,
  text,
  view,
} from '../../../shared/elements.js'
import { createViewPager } from '../../../view-pager/index.js'
import { createScrollCoordinator } from '../../index.js'

export function story({ number, title }) {
  return view(
    'sc-story',
    view('sc-story-number', text('sc-number', number)),
    view('sc-story-copy', text('sc-story-title', title)),
  )
}
export function storyList(id, bounces = true) {
  const list = createList({
    className: 'sc-list',
    estimatedItemSize: 80,
    bounces,
    data: Array.from(
      { length: 16 },
      (_, i) => ({
        number: String(i + 1).padStart(2, '0'),
        title: stories[i % stories.length],
      }),
    ),
    getKey: (_, i) => id + '-' + i,
    renderItem: story,
  })
  __SetID(list.element, id)
  return list
}
export function tabBar() {
  const bar = attributes(
    __CreateElement('scroll-coordinator-slot-drag', pageId()),
    { 'enable-drag': false },
  )
  __SetClasses(bar, 'sc-tabs')
  return bar
}
export function collection(
  root,
  title,
  content,
  { refreshInSlot = false } = {},
) {
  const status = text('sc-toolbar-status', 'Explore')
  const description = text('sc-detail-title', 'Latest stories')
  const details = attributes(view('sc-details', description), {
    flatten: false,
  })
  __SetID(details, 'collection-details')
  let section = '', pinned = false, enabled = true
  function update() {
    setText(
      status,
      (section ? section + ' · ' : '') + (pinned ? 'Pinned' : 'Explore'),
    )
    flush()
  }
  const coordinator = createScrollCoordinator({
    className: 'sc-coordinator',
    toolbar: view(
      'sc-toolbar',
      text('sc-toolbar-title', 'The collection'),
      status,
    ),
    headers: view(
      'sc-cover',
      view('sc-hero', text('sc-hero-title', 'Field notes')),
      details,
    ),
    slot: content,
    onSticky() {
      pinned = true
      update()
    },
    onLeaveSticky() {
      pinned = false
      update()
    },
  })
  __SetID(coordinator.element, 'collection')
  if (refreshInSlot) __SetAttribute(coordinator.element, 'refresh-mode', 'page')
  const lock = text('sc-control-label', 'Lock')
  const controls = view(
    'sc-controls',
    action(
      'sc-control',
      'sc-control-label',
      'Expand',
      () => coordinator.scrollToTop(),
    ),
    action(
      'sc-control',
      'sc-control-label',
      'Collapse',
      () => coordinator.scrollToSticky(),
    ),
    action(
      'sc-control',
      'sc-control-label',
      'Details',
      () => coordinator.scrollIntoView(details),
    ),
    createButton({
      className: 'sc-control',
      content: lock,
      onClick() {
        enabled = !enabled
        setText(lock, enabled ? 'Lock' : 'Unlock')
        coordinator.setEnabled(enabled)
      },
    }),
  )
  append(root, view('sc-masthead', text('sc-mode', title)), controls)
  return {
    element: coordinator.element,
    description,
    select(name) {
      section = name
      update()
    },
    destroy: coordinator.destroy,
  }
}
export function collectionPager(
  root,
  title,
  sections,
  pages,
  refreshInSlot = false,
) {
  const labels = sections.map(name => text('sc-tab-label', name))
  const buttons = labels.map((content, i) =>
    createButton({
      className: 'sc-tab',
      content,
      onClick: () => pager.scrollToPage(i),
    })
  )
  const marker = view('sc-tab-indicator')
  function select(index) {
    const previous = __GetParent(marker)
    if (previous) __RemoveElement(previous, marker)
    append(buttons[index], marker)
    labels.forEach((label, i) =>
      __SetClasses(
        label,
        i === index ? 'sc-tab-label sc-selected' : 'sc-tab-label',
      )
    )
    control.select(sections[index])
  }
  const pager = createViewPager({
    data: pages,
    className: 'sc-pager',
    itemClassName: 'sc-pager-item',
    renderItem: page => page.element,
    onPageChange: e => select(detail(e).index),
  })
  __SetID(pager.element, 'collection-pages')
  const slot = view('sc-page', append(tabBar(), ...buttons), pager.element)
  const control = collection(root, title, slot, { refreshInSlot })
  append(root, view('sc-frame', control.element))
  select(0)
  return disposeTogether(control, pager, ...pages)
}
export function refreshArea(content, name, onUpdate) {
  const element = styled(
    __CreateElement('refresh', pageId()),
    'width:100%;height:100%;display:flex;flex-direction:column',
  )
  attributes(element, {
    'enable-refresh': true,
    'enable-loadmore': false,
    'detect-scrollchild': true,
  })
  const header = styled(
    __CreateElement('refresh-header', pageId()),
    'width:100%;height:max-content;position:absolute;overflow:visible',
  )
  const message = text('sc-refresh-label', '')
  append(element, append(header, view('sc-refresh-content', message)), content)
  let timer, count = 0
  function progress(percent) {
    setText(message, 'Pull to refresh ' + name + ' · ' + percent + '%')
    flush()
  }
  progress(0)
  const stop = listen(element, 'headeroffset', e => {
    const { isDragging, offsetPercent } = detail(e)
    if (isDragging && timer == null) progress(Math.round(offsetPercent * 100))
  })
  const refresh = listen(element, 'startrefresh', e => {
    const source = detail(e).isManual ? 'drag' : 'startRefresh'
    if (timer != null) clearTimeout(timer)
    setText(message, 'Refreshing ' + name + '...')
    flush()
    timer = setTimeout(() => {
      timer = undefined
      onUpdate(++count, source)
      progress(0)
      __InvokeUIMethod(element, 'finishRefresh', {}, () => {})
    }, 1400)
  })
  return {
    element,
    destroy() {
      stop()
      refresh()
      if (timer != null) clearTimeout(timer)
    },
  }
}
