// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Sheet/shared/base.css'
import '../../../../apps/examples/Sheet/shared/surfaces.css'
import '../../../../apps/examples/Sheet/SafeArea/index.css'
import { scrollArea } from './shared/demo.js'
import { chapters, insetBody, surfacePanel } from './shared/surface.js'
import { action } from '../../examples/shared/demo.js'
import {
  append,
  attributes,
  styled,
  text,
  view,
} from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  __SetClasses(root, 'demo-container luna-light')
  const button = (label, fn) => action('action', 'action-label', label, fn)
  append(
    root,
    view(
      'launcher',
      text('title', 'Room for the content'),
      text(
        'description',
        'Drag up, then release: the panel widens while content stays inside the top and right guides.',
      ),
      button('Open reader', () => sheet.open()),
    ),
  )
  const grabber = view('grabber')
  __SetID(grabber, 'safe-area-grabber')
  const header = view(
    'header',
    text('reader-title', 'Reader'),
    button('Close', () => sheet.close()),
  )
  __SetID(header, 'safe-area-header')
  const controls = view(
    'controls',
    button('45%', () => sheet.snapTo(0)),
    button('Fullscreen', () => sheet.snapTo(1)),
  )
  const scroll = scrollArea('reader-scroll', chapters())
  __SetID(scroll.element, 'safe-area-scroll')
  __SetAttribute(scroll.element, 'event-through', false)
  const body = insetBody('sheet-body', [header, controls, scroll.element], {
    top: 64,
    right: 84,
  })
  const sheet = surfacePanel(root, {
    body,
    scroll,
    snapPoints: ['45%', '100%'],
    springWidth: true,
    backdropClass: 'sheet-backdrop',
    contentClass: 'sheet-surface',
    innerClass: 'sheet-layout',
    frame(width, progress) {
      const start = Math.min(664, width / 2)
      return {
        width: start + (width - start) * progress,
        bottom: 8 * (1 - progress),
        radius: 24 * (1 - progress),
      }
    },
    nodes: [view('handle', grabber), body.element],
  })
  const guide = attributes(
    styled(view('inset-guide'), 'top:64px;right:84px;bottom:0;left:0'),
    { 'native-interaction-enabled': false, 'user-interaction-enabled': false },
  )
  __SetID(guide, 'safe-area-guide')
  append(sheet.element, guide)
  return sheet
})
