// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Swiper/Common/Card/styles.css'
import '../../../../apps/examples/Swiper/Common/Indicator/styles.css'
import '../../../../apps/examples/Swiper/Common/Demo/styles.css'
import { carousel, centeredScale } from './shared/demo.js'
import { example } from '../../shared/example.js'

example(root => {
  return carousel(root, {
    count: 5,
    itemHeight: 250,
    mode: 'custom',
    customAnimation: centeredScale(false),
    caption:
      'Custom mode keeps the active slide centered while scaling neighbors.',
  })
})
