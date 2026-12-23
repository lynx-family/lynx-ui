// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Sheet/shared/ActionButton/index.css'
import '../../../../apps/examples/Sheet/shared/SnapButton/index.css'
import '../../../../apps/examples/Sheet/shared/TriggerButton/index.css'
import '../../../../apps/examples/Sheet/shared/base.css'
import '../../../../apps/examples/Sheet/shared/surfaces.css'
import '../../../../apps/examples/Sheet/Transition/index.css'
import { scrollArea } from './shared/demo.js'
import {
  chapters,
  launch,
  surfaceAction,
  surfacePanel,
} from './shared/surface.js'
import { view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  launch(
    root,
    'Room to read',
    'Release at fullscreen to widen the panel. Text keeps its natural size.',
    'Open reader',
    () => {
      animated = false
      sheet.open()
    },
  )
  let animated = false
  const controls = view(
    'surface-controls',
    surfaceAction('45%', () => sheet.snapTo(0)),
    surfaceAction('70%', () => sheet.snapTo(1)),
    surfaceAction('Fullscreen', () => sheet.snapTo(2)),
    surfaceAction(
      'Instant fullscreen',
      () => sheet.snapTo(2, { animate: false }),
    ),
    surfaceAction('Close', () => sheet.close()),
  )
  const scroll = scrollArea('surface-scroll', chapters())
  const sheet = surfacePanel(root, {
    scroll,
    snapPoints: ['45%', '70%', '100%'],
    frame: (width, full) => ({
      width: full ? width : Math.min(664, width - 48),
      radius: full ? 0 : 24,
      bottom: full ? 0 : 8,
      transition: animated
        ? 'width 280ms ease-out, left 280ms ease-out'
        : 'none',
    }),
    onSnapStart(index, size, animate) {
      animated = animate
      sheet.resize(index === 2 ? 1 : 0)
    },
    nodes: [
      view('sheet-handle'),
      view('surface-body', controls),
      scroll.element,
    ],
  })
  return sheet
})
