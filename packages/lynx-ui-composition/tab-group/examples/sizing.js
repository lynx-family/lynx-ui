// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/TabGroup/shared/base.css'
import '../../../../apps/examples/TabGroup/Sizing/index.css'
import { tabStrip } from './shared/demo.js'
import { tabs } from '../../../../apps/examples/TabGroup/Sizing/data.ts'
import { disposeTogether } from '../../examples/shared/demo.js'
import { append, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  const equal = tabStrip(tabs, { itemClass: 'tab-item tab-item-equal' })
  const content = tabStrip(tabs)
  append(
    root,
    view('example-section', text('caption', 'Equal width'), equal.element),
    view('example-section', text('caption', 'Content width'), content.element),
  )
  return disposeTogether(equal, content)
})
