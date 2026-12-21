// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.
// cspell:words LYNXLTRBOUNCE LYNXRTLBOUNCE

import { bounceEdges, bounceTag } from '../../../examples/shared/bounce.js'
import { disposeTogether } from '../../../examples/shared/demo.js'
import { append, text, view } from '../../../shared/elements.js'
import { createScrollView } from '../../index.js'

export function bouncingCards(root, rtl) {
  if (rtl) __AddClass(root, 'rtl-scope')
  const letters = rtl ? 'LYNXRTLBOUNCE' : 'LYNXLTRBOUNCE'
  const cards = [...letters].map(letter =>
    view(
      'card',
      view(
        'circle',
        text('letter', letter),
        text('title', rtl ? 'Bounces RTL' : 'ScrollView Bounces'),
        text('subtitle subtitle--ltr', '@lynx-js/lynx-ui'),
      ),
    )
  )
  const row = view('scroll-view-content', ...cards)
  if (rtl) {
    __AddInlineStyle(row, 'direction', 'ltr')
    __AddInlineStyle(row, 'flex-direction', 'row-reverse')
  }
  const scroll = createScrollView({
    className: 'scroll-view',
    scrollOrientation: 'horizontal',
    content: row,
  })
  const edges = bounceEdges(scroll.element, {
    rtl,
    upper: bounceTag('bounce-tag', true),
    lower: bounceTag('bounce-tag', false),
  })
  append(root, view('demo-scroll-region', edges.element))
  return disposeTogether(edges, scroll)
}
