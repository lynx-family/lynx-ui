// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Sortable/Performance/index.css'
import {
  ITEM_COUNT,
  createPerformanceData,
} from '../../../../apps/examples/Sortable/Performance/data.ts'
import { disposeTogether } from '../../examples/shared/demo.js'
import { createScrollView } from '../../scroll-view/index.js'
import { append, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createSortable } from '../index.js'

example(root => {
  __SetClasses(root, 'demo-container luna-light')
  const scroll = createScrollView({
    enableNewArch: false,
    className: 'sortable-scroll',
  })
  let data = createPerformanceData()
  let flowId
  const trace = globalThis.lynx?.performance
  const sort = createSortable({
    data,
    className: 'sortable-list',
    scrollElement: () => scroll.element,
    scrollableStickyUpperOffset: 24,
    scrollableStickyLowerOffset: 24,
    renderItem({ dataItem: item }) {
      const handle = view('drag-handle', text('drag-handle-icon', '≡'))
      const copy = view(
        'order-card-copy',
        text('order-eyebrow', item.id + ' · ' + item.region),
        text('order-title', item.title),
        text('order-assignee', '◉ ' + item.assignee),
        view(
          'order-code-row',
          text('order-code', item.trackingCode),
          text('order-tag', 'COD'),
        ),
      )
      return {
        element: view('order-card', view('order-card-content', copy, handle)),
        handle,
      }
    },
    onDragChange(active) {
      scroll.setEnabled(!active)
      if (active && trace?.isProfileRecording?.()) {
        flowId = trace.profileFlowId()
        trace.profileStart('Sortable90::dragGesture', { flowId })
        trace.profileMark('Sortable90::dragStart', { flowId })
      }
    },
    onSortEnd(next) {
      if (flowId != null && trace?.isProfileRecording?.()) {
        const changedPositions = next.filter((item, i) =>
          item !== data[i]
        ).length
        trace.profileMark('Sortable90::sortCommit', {
          flowId,
          args: { changedPositions: String(changedPositions) },
        })
        trace.profileEnd()
        flowId = undefined
      }
      data = next
    },
  })
  append(scroll.element, sort.element)
  append(
    root,
    view(
      'header',
      text('item-count', ITEM_COUNT + ' items'),
      text('instruction', 'Drag the handle; hold near an edge to auto-scroll'),
    ),
    view(
      'trace-hint',
      text(
        'trace-hint-text',
        'Trace markers: Sortable90::dragStart → Sortable90::sortCommit',
      ),
    ),
    scroll.element,
  )
  if (trace?.isProfileRecording?.()) {
    trace.profileMark('Sortable90::mounted', {
      args: { dataItems: String(ITEM_COUNT) },
    })
  }
  return disposeTogether(sort, scroll)
})
