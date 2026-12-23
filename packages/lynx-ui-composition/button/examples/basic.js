// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Button/Basic/index.css'
import '../../../../apps/examples/Button/shared/Heart/index.css'
import { append, styled, text, view } from '../../shared/elements.js'
import { canvas, example } from '../../shared/example.js'
import { createButton } from '../index.js'

example(root => {
  const inner = view('button', text('button-text', 'Button'))
  const heart = styled(
    view('heart'),
    'clip-path:path("M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5");',
  )
  append(
    canvas(root, 'rose'),
    createButton({
      className: 'button-root',
      content: inner,
      onActiveChange: active =>
        __SetClasses(inner, active ? 'button active' : 'button'),
      onClick: () => console.info('clicked'),
    }),
    createButton({
      className: 'button',
      content: [heart, text('button-text', 'Button')],
    }),
  )
})
