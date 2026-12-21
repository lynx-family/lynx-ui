// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Swiper/Common/Button/styles.css'
import '../../../../apps/examples/Swiper/Common/Card/styles.css'
import '../../../../apps/examples/Swiper/Common/Indicator/styles.css'
import '../../../../apps/examples/Swiper/DifferentHeight/styles.css'
import { carousel, slideCard, viewportWidth } from './shared/demo.js'
import { example } from '../../shared/example.js'

example(root => {
  __SetClasses(root, 'container lunaris-dark')
  return carousel(root, {
    controls: true,
    count: 5,
    initialIndex: 2,
    spaceBetween: 16,
    containerWidth: viewportWidth(),
    trackStyle: { alignItems: 'end' },
    renderItem: i => slideCard(i, [200, 300, 350][i % 3]),
  })
})
