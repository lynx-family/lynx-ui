// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Slider/shared/base.css'
import '../../../../apps/examples/Slider/shared/slider-primitives.css'
import '../../../../apps/examples/Slider/Facade/index.css'
import { section, sliderRow } from './shared/demo.js'
import { disposeTogether } from '../../examples/shared/demo.js'
import { append, view } from '../../shared/elements.js'
import { canvas, example } from '../../shared/example.js'

example(root => {
  const rows = [
    sliderRow(.4),
    sliderRow(.72, '', { thumb: view('slider-thumb-pill') }),
    sliderRow(.45, '', { disabled: true }),
  ]
  append(
    canvas(root, 'berry'),
    section(
      'Facade',
      'A single-component wrapper built from Slider primitives. This example shows how to compose your own facade for simple use cases.',
      ...rows.map(r => r.element),
    ),
  )
  return disposeTogether(...rows)
})
