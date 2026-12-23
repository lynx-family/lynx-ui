// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Slider/shared/base.css'
import '../../../../apps/examples/Slider/Progress/index.css'
import { percent, section } from './shared/demo.js'
import { disposeTogether } from '../../examples/shared/demo.js'
import { append, setText, text, view } from '../../shared/elements.js'
import { canvas, example } from '../../shared/example.js'
import { createSlider } from '../index.js'

example(root => {
  const controls = []
  function bar(value, secondary = false) {
    const slider = createSlider({
      className: 'progress-root',
      trackClass: 'progress-track',
      indicatorClass: secondary
        ? 'progress-indicator progress-indicator-secondary'
        : 'progress-indicator',
      defaultValue: value,
      disabled: true,
    })
    controls.push(slider)
    return slider
  }
  function transfer(title, step, delay, secondary) {
    const label = text('progress-value', '0%')
    const slider = bar(0, secondary)
    let value = 0
    const timer = setInterval(() => {
      value = value >= 1 ? 0 : Math.min(1, value + step)
      setText(label, percent(value))
      slider.setValue(value)
    }, delay)
    controls.push(() => clearInterval(timer))
    return view(
      'progress-row',
      view('progress-meta', text('progress-label', title), label),
      slider.element,
    )
  }
  const downloads = section(
    'Progress (No Thumb)',
    'SliderRoot + SliderIndicator without SliderThumb, used as a read-only progress indicator.',
    transfer('Downloading...', .02, 80, false),
    transfer('Uploading...', .01, 100, true),
  )
  const rows = [.25, .5, .75, 1].map(v =>
    view(
      'static-row',
      text('static-label', percent(v)),
      view('static-bar-wrapper', bar(v).element),
    )
  )
  append(
    canvas(root, 'berry'),
    downloads,
    section(
      'Static Progress',
      'Fixed progress values showing various completion states.',
      view('progress-row', ...rows),
    ),
  )
  return disposeTogether(...controls)
})
