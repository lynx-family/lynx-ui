// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Sheet/shared/SnapButton/index.css'
import '../../../../apps/examples/Sheet/shared/TriggerButton/index.css'
import '../../../../apps/examples/Sheet/shared/base.css'
import { panel, snap, trigger } from './shared/demo.js'
import { append, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  append(root, trigger('Open Sheet', () => sheet.open()))
  const sheet = panel(root, {
    snapPoints: ['25%', '75%'],
    duration: 320,
    snapAnimation: { type: 'tween', duration: 320 },
    nodes: [
      view('sheet-handle'),
      view(
        'control-panel',
        text('header-text', 'Drag to resize'),
        view(
          'button-group',
          snap('25%', () => sheet.snapTo(0)),
          snap('75%', () => sheet.snapTo(1)),
          snap('Close', () => sheet.close()),
        ),
      ),
    ],
  })
  sheet.open()
  return sheet
})
