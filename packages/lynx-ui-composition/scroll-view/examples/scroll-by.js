// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/ScrollView/ScrollBy/index.css'
import { action } from '../../examples/shared/demo.js'
import { append, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createScrollView } from '../index.js'

example(root => {
  const scroll = createScrollView({
    enableNewArch: false,
    enableScroll: false,
    className: 'scroll-view',
    content: view(
      'scroll-view-content',
      ...Array.from({ length: 24 }, (_, i) =>
        view(
          'card',
          text('card-title', 'Item ' + (i + 1)),
          text('card-subtitle', 'scrollBy target content'),
        )),
    ),
  })
  __SetID(scroll.element, 'scrollByDemoView')
  append(
    root,
    view(
      'toolbar',
      action('button', 'button-text', 'Scroll Up', () => scroll.scrollBy(-160)),
      action(
        'button button--primary',
        'button-text',
        'Scroll Down',
        () => scroll.scrollBy(160),
      ),
    ),
    scroll.element,
  )
  return scroll
})
