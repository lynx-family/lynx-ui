// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.
// cspell:words FEEDLISTRTL

import { bounceEdges, bounceTag } from '../../../examples/shared/bounce.js'
import { disposeTogether } from '../../../examples/shared/demo.js'
import { createList } from '../../../list/index.js'
import { append, text, view } from '../../../shared/elements.js'

export function horizontalFeed(root, rtl) {
  if (rtl) __AddClass(root, 'rtl-scope')
  const letters = rtl ? 'FEEDLISTRTL' : 'HORIZONTAL'
  const list = createList({
    className: 'feed-list',
    style: 'width:100%;height:100%',
    scrollOrientation: 'horizontal',
    data: [null, ...letters, null],
    getKey: (item, i) =>
      item ? 'card-' + (i - 1) : (i ? 'feed-end-gap' : 'feed-start-gap'),
    renderItem(letter) {
      if (!letter) return view('edge-gap')
      const card = view(
        'card-shell',
        view(
          'feed-card-horizontal',
          text('feed-card-horizontal__letter', letter),
          text(
            'feed-card-horizontal__title',
            rtl ? 'FeedList RTL' : 'FeedList Horizontal',
          ),
          text(
            'feed-card-horizontal__subtitle',
            'direction: ' + (rtl ? 'rtl' : 'ltr') + ' + useBounce',
          ),
        ),
      )
      if (rtl) __AddInlineStyle(card, 'transform', 'scaleX(-1)')
      return card
    },
  })
  // A recycled list has no flex row to reverse. Mirror the viewport
  // and restore the orientation of each card in renderItem.
  if (rtl) {
    __AddInlineStyle(list.element, 'direction', 'ltr')
    __AddInlineStyle(list.element, 'transform', 'scaleX(-1)')
  }
  __SetID(list.element, rtl ? 'feedListHorizontalRTL' : 'feedListHorizontal')
  const edges = bounceEdges(list.element, {
    rtl,
    upper: bounceTag('horizontal-bounce-tag', true),
    lower: bounceTag('horizontal-bounce-tag', false),
  })
  append(root, view('demo-list-region', edges.element))
  return disposeTogether(edges, list)
}
