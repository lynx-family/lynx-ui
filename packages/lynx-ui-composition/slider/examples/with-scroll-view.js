// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Slider/shared/slider-primitives.css'
import '../../../../apps/examples/Slider/WithScrollView/index.css'
import { percent, sliderControl } from './shared/demo.js'
import { disposeTogether } from '../../examples/shared/demo.js'
import { createScrollView } from '../../scroll-view/index.js'
import { append, setText, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  const controls = []
  function card(index) {
    const value = text('card-value', '50%')
    const slider = sliderControl({
      defaultValue: .5,
      onValueChange: v => setText(value, percent(v)),
    })
    controls.push(slider)
    return view(
      'card',
      text('card-title', 'Slider ' + index),
      value,
      slider.element,
    )
  }
  const rows = Array.from({ length: 8 }, (_, i) => {
    const row = createScrollView({
      enableNewArch: false,
      className: 'horizontal-scroll',
      scrollOrientation: 'horizontal',
      content: view(
        'horizontal-content',
        card(i * 3 + 1),
        card(i * 3 + 2),
        card(i * 3 + 3),
      ),
    })
    controls.push(row)
    return view(
      'horizontal-section',
      text('section-title', 'Section ' + (i + 1)),
      row.element,
    )
  })
  const scroll = createScrollView({
    enableNewArch: false,
    className: 'vertical-scroll',
    content: view('vertical-scroll-content', ...rows),
  })
  append(root, text('header', 'Slider in Nested ScrollView'), scroll.element)
  return disposeTogether(scroll, ...controls)
})
