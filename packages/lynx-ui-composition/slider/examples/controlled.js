// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Slider/shared/OptionChipRow/index.css'
import '../../../../apps/examples/Slider/shared/base.css'
import '../../../../apps/examples/Slider/shared/slider-primitives.css'
import '../../../../apps/examples/Slider/Controlled/index.css'
import {
  choices,
  percent,
  section,
  sliderControl,
  sliderRow,
} from './shared/demo.js'
import { disposeTogether } from '../../examples/shared/demo.js'
import { append, flush, setText, text, view } from '../../shared/elements.js'
import { canvas, example } from '../../shared/example.js'

example(root => {
  const label = text('slider-label', '32%')
  const chips = choices('option-chip')
  const slider = sliderControl({
    defaultValue: .32,
    onDragging() {
      setText(label, 'Dragging...')
      flush()
    },
    onValueChange: value => chips.select(x => Math.abs(x - value) < .001),
    onValueCommit: show,
  })
  function show(value) {
    setText(label, percent(value))
    chips.select(x => Math.abs(x - value) < .001)
    flush()
  }
  const buttons = [0, .25, .5, .75, 1].map(value =>
    chips.add(percent(value), value, () => {
      slider.setValue(value)
      show(value)
    })
  )
  const stepped = sliderRow(.5, ' — Step: 10%', { step: .1 })
  append(
    canvas(root, 'berry'),
    section(
      'Controlled',
      'Pass `value` and `onValueChange` to fully control the slider from the outside. Use preset chips to jump to specific values.',
      view('row', label, slider.element),
      view('option-chip-row', ...buttons),
    ),
    section(
      'Stepped',
      'A slider with `step=0.1` that snaps to 10% increments.',
      stepped.element,
    ),
  )
  return disposeTogether(slider, stepped)
})
