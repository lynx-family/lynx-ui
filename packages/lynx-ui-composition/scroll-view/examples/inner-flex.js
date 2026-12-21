// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.
// cspell:words LYNXUIREACTLYNX

import '../../../../apps/examples/ScrollView/InnerFlex/index.css'
import { append, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createScrollView } from '../index.js'

example(root => {
  __SetClasses(root, 'container lunaris-dark')
  function card(letter) {
    const label = letter
      ? [text('letter', letter)]
      : [
        text('auto-title', 'Flex Grow: 1'),
        text('auto-subtitle', 'Consumes remaining space'),
      ]
    return view(
      letter ? 'card' : 'card auto',
      view(
        'card-content',
        ...label,
        text('title', 'ScrollView'),
        text('subtitle', '@lynx-js/lynx-ui'),
      ),
    )
  }
  const scroll = createScrollView({
    className: 'scroll-view',
    scrollOrientation: 'horizontal',
    content: view(
      'scroll-view-content',
      card(),
      ...[...'LYNXUIREACTLYNX'].map(letter => card(letter)),
    ),
  })
  append(root, scroll.element)
  return scroll
})
