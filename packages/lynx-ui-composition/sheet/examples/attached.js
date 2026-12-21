// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Sheet/shared/ActionButton/index.css'
import '../../../../apps/examples/Sheet/shared/SnapButton/index.css'
import '../../../../apps/examples/Sheet/shared/TriggerButton/index.css'
import '../../../../apps/examples/Sheet/shared/base.css'
import '../../../../apps/examples/Sheet/shared/surfaces.css'
import '../../../../apps/examples/Sheet/Attached/index.css'
import { panel } from './shared/demo.js'
import { launch, surfaceAction } from './shared/surface.js'
import { text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  launch(
    root,
    'An anchored panel',
    'Pull beyond the highest stop. The panel background continues to the bottom edge.',
    'Open panel',
    () => sheet.open(),
  )
  const sheet = panel(root, {
    snapPoints: ['45%', '75%'],
    innerClass: 'surface-layout',
    nodes: [
      view('sheet-handle'),
      view(
        'surface-body',
        text('surface-title', 'Room to stretch'),
        text(
          'surface-copy',
          'Drag the panel upward past its stop, then let go. The surface stays painted below the content while it springs back.',
        ),
        view(
          'surface-controls',
          surfaceAction('45%', () => sheet.snapTo(0)),
          surfaceAction('75%', () => sheet.snapTo(1)),
          surfaceAction('Close', () => sheet.close()),
        ),
      ),
    ],
  })
  return sheet
})
