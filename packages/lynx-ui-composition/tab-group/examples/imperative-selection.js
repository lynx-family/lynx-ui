// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/TabGroup/shared/base.css'
import '../../../../apps/examples/TabGroup/ImperativeSelection/index.css'
import { tabStrip } from './shared/demo.js'
import { tabs } from '../../../../apps/examples/TabGroup/ImperativeSelection/data.ts'
import { action } from '../../examples/shared/demo.js'
import { append, text } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  const group = tabStrip(tabs)
  append(
    root,
    text('caption', 'Imperative selection'),
    group.element,
    action(
      'button',
      'button-label',
      'Select Waxing Crescent smoothly',
      () => group.select(1, true),
    ),
    action(
      'button',
      'button-label',
      'Select Full Moon instantly',
      () => group.select(4, false),
    ),
  )
  return group
})
