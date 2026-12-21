// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Sheet/shared/ActionButton/index.css'
import '../../../../apps/examples/Sheet/shared/SnapButton/index.css'
import '../../../../apps/examples/Sheet/shared/TriggerButton/index.css'
import '../../../../apps/examples/Sheet/shared/base.css'
import '../../../../apps/examples/Sheet/Imperative/index.css'
import { closeButton, panel, snap, trigger } from './shared/demo.js'
import { append, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  append(
    root,
    text('title-text', 'Imperative Sheet'),
    trigger('Open Sheet (via ref)', () => sheet.open()),
  )
  const snapPoints = ['40%', '60%', '90%']
  const sheet = panel(root, {
    snapPoints,
    snapAnimation: { type: 'spring', stiffness: 300, damping: 20 },
    nodes: [
      view('sheet-handle'),
      view(
        'control-panel',
        text('header-text', 'Imperative Methods'),
        view(
          'button-group',
          ...snapPoints.map((label, i) => snap(label, () => sheet.snapTo(i))),
          snap('Expand (Max)', () => sheet.snapTo(2)),
          snap('Collapse (Min)', () => sheet.snapTo(0)),
        ),
        closeButton('Close', () => sheet.close()),
      ),
    ],
  })
  return sheet
})
