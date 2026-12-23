// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/TabGroup/shared/base.css'
import '../../../../apps/examples/TabGroup/IndicatorMotion/index.css'
import { tabStrip } from './shared/demo.js'
import { tabs } from '../../../../apps/examples/TabGroup/IndicatorMotion/data.ts'
import { disposeTogether } from '../../examples/shared/demo.js'
import { append, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  const spring = tabStrip(tabs, {
    initialIndex: 1,
    indicatorAnimation: {
      type: 'spring',
      stiffness: 420,
      damping: 34,
      mass: 1,
    },
  })
  const instant = tabStrip(tabs, { instant: true })
  append(
    root,
    view(
      'example-section',
      text('caption', 'Custom spring animation'),
      spring.element,
    ),
    view(
      'example-section',
      text('caption', 'Instant movement'),
      instant.element,
    ),
  )
  return disposeTogether(spring, instant)
})
