// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/TabGroup/shared/base.css'
import '../../../../apps/examples/TabGroup/InitialSelection/index.css'
import { tabStrip } from './shared/demo.js'
import { tabs } from '../../../../apps/examples/TabGroup/InitialSelection/data.ts'
import { append, text } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  const group = tabStrip(tabs, { initialIndex: 2 })
  append(
    root,
    text('caption', 'Initial selection: First Quarter'),
    group.element,
  )
  return group
})
