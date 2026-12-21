// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Slider/Basic/index.css'
import { formatPercentage } from '../../../../apps/examples/Slider/shared/formatPercentage.ts'
import { append, setText, styled, text, view } from '../../shared/elements.js'
import { canvas, example } from '../../shared/example.js'
import { createSlider } from '../index.js'

example(root => {
  const controls = []
  function row(defaultValue, disabled = false, enableRTL = false) {
    const label = text(
      disabled ? 'slider-label disabled' : 'slider-label',
      disabled ? 'Disabled' : formatPercentage(defaultValue),
    )
    const slider = createSlider({
      defaultValue,
      disabled,
      enableRTL,
      className: 'slider-root',
      trackClass: 'slider-track',
      indicatorClass: 'slider-indicator',
      thumbClass: 'slider-thumb-wrapper',
      thumb: view(disabled || enableRTL ? 'slider-thumb' : 'slider-thumb-pill'),
      onValueChange: value => setText(label, formatPercentage(value)),
    })
    controls.push(slider)
    if (enableRTL) __SetInlineStyles(label, 'align-self:flex-end')
    return styled(
      view(enableRTL ? 'row rtl-card' : 'row', label, slider.element),
      'overflow:visible',
    )
  }
  function section(...children) {
    return styled(view('section', ...children), 'overflow:visible')
  }
  append(
    canvas(root, 'berry'),
    section(
      text('title', 'Variant'),
      text(
        'desc',
        'A slider with a bordered thumb and a filled thumb side by side.',
      ),
      row(0.68),
      row(0.45, true),
    ),
    section(
      text('title', 'RTL'),
      text(
        'desc',
        'A slider with `enableRTL` and CSS `direction: rtl`. The indicator grows from right to left.',
      ),
      row(0.4, false, true),
    ),
  )
  return { destroy: () => controls.forEach(control => control.destroy()) }
})
