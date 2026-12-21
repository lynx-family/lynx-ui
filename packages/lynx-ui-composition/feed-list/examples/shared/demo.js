// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.
// cspell:words FEEDLISTRTL

import { bounceTag } from '../../../examples/shared/bounce.js'
import { append, text, view } from '../../../shared/elements.js'
import { createFeedList } from '../../index.js'

export function horizontalFeed(root, rtl) {
  if (rtl) __AddClass(root, 'rtl-scope')
  const letters = rtl ? 'FEEDLISTRTL' : 'HORIZONTAL'
  const list = createFeedList({
    enableRTL: rtl,
    listId: rtl ? 'feedListHorizontalRTL' : 'feedListHorizontal',
    bounceableOptions: {
      enableBounces: true,
      upperBounceItem: bounceTag('horizontal-bounce-tag', true),
      lowerBounceItem: bounceTag('horizontal-bounce-tag', false),
    },
    className: 'feed-list',
    style: 'width:100%;height:100%',
    scrollOrientation: 'horizontal',
    data: [null, ...letters, null],
    getKey: (item, i) =>
      item ? 'card-' + (i - 1) : (i ? 'feed-end-gap' : 'feed-start-gap'),
    renderItem(letter) {
      if (!letter) return view('edge-gap')
      return view(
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
    },
  })
  append(root, view('demo-list-region', list.element))
  return list
}
