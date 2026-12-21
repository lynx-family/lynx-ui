// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Sheet/shared/ActionButton/index.css'
import '../../../../apps/examples/Sheet/shared/SnapButton/index.css'
import '../../../../apps/examples/Sheet/shared/TriggerButton/index.css'
import '../../../../apps/examples/Sheet/shared/base.css'
import '../../../../apps/examples/Sheet/GestureList/index.css'
import { gestureControls, panel, trigger } from './shared/demo.js'
import { createList } from '../../list/index.js'
import { append, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  append(
    root,
    text('title-text', 'Gesture Sheet + List'),
    text(
      'subtitle-text',
      'The shared gesture expands the Sheet fully before the List scrolls.',
    ),
    trigger('Open Sheet', () => sheet.open()),
  )
  const scroll = createList({
    className: 'nested-list',
    bounces: true,
    upperThreshold: 1,
    data: Array.from({ length: 30 }, (_, i) => i),
    getKey: i => 'item-' + i,
    renderItem: i =>
      view('list-item', text('list-item-text', 'List item ' + (i + 1))),
  })
  const snapPoints = ['35%', '65%', '90%']
  const sheet = panel(root, {
    scroll,
    snapPoints,
    innerClass: 'gesture-sheet-inner',
    nodes: [
      view('sheet-handle'),
      view(
        'example-description',
        text('example-label', 'Natural handoff'),
        text('example-copy', 'Up: Sheet then List · Down: List then Sheet'),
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
