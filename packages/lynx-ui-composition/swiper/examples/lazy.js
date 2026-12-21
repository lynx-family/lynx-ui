// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Swiper/Common/Card/styles.css'
import '../../../../apps/examples/Swiper/Common/Indicator/styles.css'
import '../../../../apps/examples/Swiper/Common/Demo/styles.css'
import { carousel, edgeLabel, slideCard, viewportWidth } from './shared/demo.js'
import { disposeTogether } from '../../examples/shared/demo.js'
import { createLazyComponent } from '../../lazy-component/index.js'
import { example } from '../../shared/example.js'

example(root => {
  const lazy = []
  const slides = carousel(root, {
    count: 7,
    align: 'start',
    containerWidth: viewportWidth(),
    itemHeight: 250,
    spaceBetween: 16,
    caption: 'Each slide body is mounted through LazyComponent.',
    bounceConfig: {
      enable: true,
      startBounceItemWidth: 0,
      endBounceItemWidth: 80,
      endBounceItem: edgeLabel('Show More'),
    },
    renderItem(i) {
      const item = createLazyComponent({
        estimatedStyle: 'width:100%;height:100%',
        render: () => slideCard(i),
      })
      lazy.push(item)
      return item.element
    },
  })
  return disposeTogether(slides, ...lazy)
})
