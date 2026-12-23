// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Sheet/shared/ActionButton/index.css'
import '../../../../apps/examples/Sheet/shared/SnapButton/index.css'
import '../../../../apps/examples/Sheet/shared/TriggerButton/index.css'
import '../../../../apps/examples/Sheet/shared/base.css'
import '../../../../apps/examples/Sheet/GestureScrollView/index.css'
import { gestureControls, panel, scrollArea, trigger } from './shared/demo.js'
import { append, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  append(
    root,
    text('title-text', 'Gesture Sheet + ScrollView'),
    text(
      'subtitle-text',
      'Drag once: the Sheet expands first, then the ScrollView continues without lifting your finger.',
    ),
    trigger('Open Sheet', () => sheet.open()),
  )
  const scroll = scrollArea(
    'nested-scroll',
    Array.from({ length: 20 }, (_, i) =>
      view(
        'nested-item',
        text('nested-item-text', 'ScrollView item ' + (i + 1)),
      )),
  )
  const snapPoints = ['45%', '90%']
  const sheet = panel(root, {
    scroll,
    snapPoints,
    innerClass: 'gesture-sheet-inner',
    nodes: [
      view('sheet-handle'),
      view(
        'example-description',
        text('example-label', 'Default handoff'),
        text(
          'example-copy',
          'Sheet expands fully, then content scrolls in the same drag',
        ),
      ),
      gestureControls(
        snapPoints[0],
        index => sheet.snapTo(index),
        snapPoints.length - 1,
      ),
      scroll.element,
    ],
  })
  return sheet
})
