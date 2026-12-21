// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Slider/shared/base.css'
import '../../../../apps/examples/Slider/Shapes/index.css'
import { section, sliderRow } from './shared/demo.js'
import { disposeTogether } from '../../examples/shared/demo.js'
import { append, view } from '../../shared/elements.js'
import { canvas, example } from '../../shared/example.js'

example(root => {
  const rows = [
    sliderRow(.4, ' — Full', { thumb: view('slider-thumb-dot') }),
    sliderRow(.55, ' — Gradient', {
      trackClass: 'slider-track slider-track-gradient',
      indicatorClass: 'slider-indicator slider-indicator-gradient',
      thumbClass: 'slider-thumb-wrapper slider-thumb-wrapper-gradient',
      thumb: view('slider-thumb-dot', view('slider-thumb-dot-ring')),
    }),
    sliderRow(.65, ' — Ring', {
      trackClass: 'slider-track slider-track-secondary',
      indicatorClass: 'slider-indicator slider-indicator-secondary',
      thumb: view('slider-thumb-ring'),
    }),
    sliderRow(.35, ' — Inverted Ring', {
      trackClass: 'slider-track slider-track-inverted',
      thumb: view(
        'slider-thumb-ring-inverted',
        view('slider-thumb-dot-ring-inverted'),
      ),
    }),
    sliderRow(.5, ' — Pill', {
      className: 'slider-root-pill',
      trackClass: 'slider-track-pill',
      indicatorClass: 'slider-indicator-pill',
      thumbClass: 'slider-thumb-pill-wrapper',
      thumb: view('slider-thumb-bar'),
    }),
  ]
  append(
    canvas(root, 'berry'),
    section(
      'Shapes',
      'Different visual shapes for thick sliders: full dot, ring, inverted ring, and pill.',
      ...rows.map(r => r.element),
    ),
  )
  return disposeTogether(...rows)
})
