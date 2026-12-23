// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Sheet/shared/ActionButton/index.css'
import '../../../../apps/examples/Sheet/shared/SnapButton/index.css'
import '../../../../apps/examples/Sheet/shared/TriggerButton/index.css'
import '../../../../apps/examples/Sheet/shared/base.css'
import '../../../../apps/examples/Sheet/GestureComposite/index.css'
import { gestureControls, panel, scrollArea, trigger } from './shared/demo.js'
import { disposeTogether } from '../../examples/shared/demo.js'
import { append, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  append(
    root,
    text('title-text', 'Gesture Sheet + Composed Content'),
    text(
      'subtitle-text',
      'Handle drag, vertical handoff, and horizontal scrolling stay separate.',
    ),
    trigger('Open composed Sheet', () => sheet.open()),
  )
  const cards = ['Overview', 'Activity', 'Insights', 'Settings'].map(label =>
    view('category-card', text('category-text', label))
  )
  const strip = scrollArea(
    'category-strip',
    view('category-row', ...cards),
    'horizontal',
  )
  const scroll = scrollArea('fold-like-content', [
    view(
      'fold-toolbar',
      text('fold-toolbar-title', 'Primary vertical owner'),
      text(
        'fold-toolbar-copy',
        'This native scroll-view coordinates vertical scrolling with the Sheet.',
      ),
    ),
    strip.element,
    ...Array.from(
      { length: 16 },
      (_, i) =>
        view(
          'feed-row',
          text('feed-title', 'Feed row ' + (i + 1)),
          text('feed-copy', 'Vertical content remains the owner.'),
        ),
    ),
  ])
  const sheet = panel(root, {
    scroll,
    snapPoints: ['45%', '90%'],
    innerClass: 'composite-layout',
    nodes: [
      view(
        'composite-handle',
        view('sheet-handle'),
        text('handle-label', 'Drag handle'),
      ),
      gestureControls('45%', i => sheet.snapTo(i)),
      scroll.element,
    ],
  })
  return disposeTogether(strip, sheet)
})
