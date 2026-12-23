// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Sheet/shared/ActionButton/index.css'
import '../../../../apps/examples/Sheet/shared/SnapButton/index.css'
import '../../../../apps/examples/Sheet/shared/TriggerButton/index.css'
import '../../../../apps/examples/Sheet/shared/base.css'
import '../../../../apps/examples/Sheet/shared/surfaces.css'
import '../../../../apps/examples/Sheet/Floating/index.css'
import { scrollArea } from './shared/demo.js'
import {
  chapters,
  launch,
  surfaceAction,
  surfacePanel,
} from './shared/surface.js'
import { createButton } from '../../button/index.js'
import { setText, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  launch(
    root,
    'A floating reading panel',
    'Change the bottom gap or surface coverage while keeping your place. Tap beside the card to dismiss it.',
    'Open panel',
    () => sheet.open(),
  )
  let bounded = true
  let bottom = 8
  const title = text('surface-title', 'Floating')
  const gap = text('surface-action-text', 'Bottom gap: 8px')
  const controls = view(
    'surface-controls',
    surfaceAction('Switch coverage', () => {
      bounded = !bounded
      setText(title, bounded ? 'Floating' : 'Attached')
      sheet.redraw()
    }),
    createButton({
      className: 'surface-action',
      content: gap,
      onClick() {
        bottom = bottom ? 0 : 8
        setText(gap, 'Bottom gap: ' + bottom + 'px')
        sheet.redraw()
      },
    }),
    surfaceAction('80%', () => sheet.snapTo(1)),
  )
  const scroll = scrollArea('surface-scroll', chapters())
  const sheet = surfacePanel(root, {
    scroll,
    snapPoints: ['45%', '80%'],
    frame: width => ({
      width: Math.min(664, width - 32),
      bottom: bounded ? bottom : 0,
      radius: 24,
      topOnly: !bounded,
    }),
    nodes: [
      view('sheet-handle'),
      view('surface-body', title, controls),
      scroll.element,
    ],
  })
  return sheet
})
