// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Swiper/CustomTinder/styles.css'
import { append, styled, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { clamp } from '../../shared/pan.js'
import { createSwiper } from '../index.js'

example(root => {
  function stack(progress, index) {
    const out = clamp(progress, -1, 0)
    const opacity = out < -.8 ? (1 + out) * 4.5 : 1 + out / 8
    return {
      transform: 'translate(' + out * 220 + 'px,' + (-18 * progress)
        + 'px) rotateZ(' + out * 15 + 'deg) scale(' + (1 - progress * .05)
        + ')',
      opacity,
      zIndex: (10 - index) * 10,
    }
  }
  const cards = createSwiper({
    data: Array.from({ length: 10 }, (_, i) => i),
    mode: 'custom',
    duration: 500,
    itemWidth: 220,
    itemHeight: 330,
    customAnimation: stack,
    customAnimationFirstScreen: stack,
    renderItem: i =>
      styled(
        view(
          'block-view',
          view(
            'card',
            text('card-text', i),
            text('title', 'Swiper'),
            text('subtitle', '@lynx-js/lynx-ui'),
          ),
        ),
        'width:100%;height:100%;display:flex;justify-content:center;align-items:center',
      ),
  })
  append(
    root,
    styled(cards.element, 'width:220px;height:330px;overflow:visible'),
  )
  return cards
})
