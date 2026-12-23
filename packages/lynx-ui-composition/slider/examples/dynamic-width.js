// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Slider/shared/OptionChipRow/index.css'
import '../../../../apps/examples/Slider/shared/base.css'
import '../../../../apps/examples/Slider/shared/slider-primitives.css'
import '../../../../apps/examples/Slider/DynamicWidth/index.css'
import { choices, percent, section, sliderControl } from './shared/demo.js'
import { screenSize } from '../../examples/shared/demo.js'
import {
  append,
  flush,
  setText,
  styled,
  text,
  view,
} from '../../shared/elements.js'
import { canvas, example } from '../../shared/example.js'

example(root => {
  const card = canvas(root, 'berry')
  const max = Math.min(
    420,
    Math.max(
      0,
      (LynxRuntime.getGlobalProps().screenWidth ?? screenSize().width) - 72,
    ),
  )
  const widths = [.56, .68, .8, .92, 1].map(ratio =>
    Math.round(max * ratio / 10) * 10
  )
  const label = text('slider-label', '')
  let width = widths[2]
  function show(value) {
    setText(label, percent(value) + ' — ' + width + 'px')
  }
  const slider = sliderControl({ defaultValue: .5, onValueChange: show })
  const chips = choices('option-chip')
  const buttons = widths.map((size, i) =>
    chips.add(size + 'px', i, () => select(i))
  )
  function select(i) {
    width = widths[i]
    styled(card, 'width:' + width + 'px')
    chips.select(index => index === i)
    show(slider.getValue())
    flush()
  }
  append(
    card,
    section(
      'Dynamic Width',
      'Tap the buttons below to change the slider container width. This tests the track layout measurement updating correctly.',
      view('row', label, slider.element),
      view('option-chip-row', ...buttons),
    ),
  )
  select(2)
  return slider
})
