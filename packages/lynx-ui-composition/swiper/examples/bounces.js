// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Swiper/Common/Card/styles.css'
import '../../../../apps/examples/Swiper/Common/Indicator/styles.css'
import '../../../../apps/examples/Swiper/Common/Demo/styles.css'
import '../../../../apps/examples/Swiper/Bounces/styles.css'
import { carousel, slideCard, viewportWidth } from './shared/demo.js'
import { view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  return carousel(root, {
    count: 4,
    initialIndex: 2,
    align: 'start',
    itemWidth: Math.min(300, viewportWidth() - 48),
    itemHeight: 220,
    containerWidth: viewportWidth(),
    spaceBetween: 16,
    clip: true,
    contentClass: 'content-area bounces-content-area',
    renderItem: i => slideCard(i, 220),
    bounceConfig: {
      enable: true,
      startBounceItemWidth: 0,
      endBounceItemWidth: 96,
      endBounceItem: view(
        'bounce-loading',
        ...['first', 'second', 'third'].map(name =>
          view('bounce-loading-dot bounce-loading-dot--' + name)
        ),
      ),
    },
  })
})
