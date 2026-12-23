// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/ScrollView/ZIndex/index.css'
import { CARDS } from '../../../../apps/examples/ScrollView/ZIndex/data.ts'
import { append, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createScrollView } from '../index.js'

example(root => {
  __AddClass(root, 'luna-gradient-rose')
  const cards = CARDS.map(card =>
    view(
      'layer-card ' + card.surfaceClassName
        + (card.raised ? ' layer-card--raised' : ''),
      view(
        'layer-card__badge' + (card.raised ? ' layer-card__badge--raised' : ''),
        text('layer-card__badge-text', card.badge),
      ),
      text('layer-card__title', card.title),
      text('layer-card__subtitle', card.subtitle),
    )
  )
  const scroll = createScrollView({
    className: 'scroll-view',
    content: view('scroll-view-content', ...cards),
  })
  append(root, scroll.element)
  return scroll
})
