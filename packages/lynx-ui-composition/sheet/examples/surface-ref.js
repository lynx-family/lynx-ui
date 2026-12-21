// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Sheet/shared/ActionButton/index.css'
import '../../../../apps/examples/Sheet/shared/SnapButton/index.css'
import '../../../../apps/examples/Sheet/shared/TriggerButton/index.css'
import '../../../../apps/examples/Sheet/shared/base.css'
import '../../../../apps/examples/Sheet/shared/surfaces.css'
import '../../../../apps/examples/Sheet/SurfaceRef/index.css'
import { launch, surfaceAction, surfacePanel } from './shared/surface.js'
import { text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  launch(root, 'A custom width spring', null, 'Open panel', () => sheet.open())
  const controls = view(
    'surface-controls',
    surfaceAction('Collapse', () => sheet.snapTo(0)),
    surfaceAction('Fullscreen', () => sheet.snapTo(1)),
    surfaceAction('Close', () => sheet.close()),
  )
  const sheet = surfacePanel(root, {
    snapPoints: ['45%', '100%'],
    springWidth: true,
    frame(width, progress) {
      const start = Math.min(664, Math.max(0, width - 48))
      return { width: start + (width - start) * progress }
    },
    nodes: [
      view('sheet-handle'),
      view(
        'surface-body',
        controls,
        text(
          'surface-copy',
          'The panel widens around its center. Text wraps as the width changes.',
        ),
      ),
    ],
  })
  return sheet
})
