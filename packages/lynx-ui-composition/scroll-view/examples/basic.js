// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/ScrollView/Basic/index.css'
import '../../../../apps/examples/ScrollView/shared/CircleCard/index.css'
import { append, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createScrollView } from '../index.js'

example(root => {
  const content = view('scroll-view-content')
  for (
    const letter of ['L', 'Y', 'N', 'X', 'U', 'I', 'L', 'Y', 'N', 'X', 'J', 'S']
  ) {
    append(
      content,
      view(
        'card',
        view(
          'circle',
          text('letter', letter),
          text('title', 'ScrollView'),
          text('subtitle', '@lynx-js/lynx-ui'),
        ),
      ),
    )
  }
  append(
    root,
    createScrollView({
      className: 'scroll-view',
      scrollOrientation: 'horizontal',
      content,
    }).element,
  )
})
