// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Sheet/shared/ActionButton/index.css'
import '../../../../apps/examples/Sheet/shared/SnapButton/index.css'
import '../../../../apps/examples/Sheet/shared/TriggerButton/index.css'
import '../../../../apps/examples/Sheet/shared/base.css'
import '../../../../apps/examples/Sheet/Directional/index.css'
import { closeButton, panel, trigger } from './shared/demo.js'
import { disposeTogether } from '../../examples/shared/demo.js'
import { append, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

const drawers = [
  {
    'title': 'Left Drawer',
    'side': 'left',
    'enableRTL': false,
    'description': 'This drawer uses side="left" with snapPoints=["fit"].',
    'note':
      'Use physical sides when the panel should stay on that edge in both LTR and RTL.',
    'contentClass': 'drawer-content drawer-content-left',
    'innerClass': 'drawer-inner-content drawer-inner-content-fit',
    'snapPoints': [
      'fit',
    ],
  },
  {
    'title': 'Right Drawer',
    'side': 'right',
    'enableRTL': false,
    'description':
      'This drawer uses side="right" with a percentage snap point.',
    'note':
      'The 72% snap point resolves against viewport width instead of viewport height.',
    'contentClass': 'drawer-content drawer-content-right',
    'innerClass': 'drawer-inner-content drawer-inner-content-percent',
    'snapPoints': [
      '72%',
    ],
  },
  {
    'title': 'Start Drawer',
    'side': 'start',
    'enableRTL': true,
    'description': 'This drawer uses side="start" with snapPoints=["fit"].',
    'note':
      'This example sets enableRTL, so start resolves to right. Disable it to make start resolve to left.',
    'contentClass': 'drawer-content drawer-content-right',
    'innerClass': 'drawer-inner-content drawer-inner-content-fit',
    'snapPoints': [
      'fit',
    ],
  },
  {
    'title': 'End Drawer',
    'side': 'end',
    'enableRTL': false,
    'description': 'This drawer uses side="end" with a percentage snap point.',
    'note':
      'Without enableRTL, end resolves to right. Turn enableRTL on to make end resolve to left.',
    'contentClass': 'drawer-content drawer-content-right',
    'innerClass': 'drawer-inner-content drawer-inner-content-percent',
    'snapPoints': [
      '72%',
    ],
  },
  {
    'title': 'RTL Left Drawer',
    'side': 'left',
    'enableRTL': true,
    'description': 'This drawer uses side="left" with enableRTL.',
    'note':
      'Physical left stays left, while the Sheet viewport direction becomes RTL.',
    'contentClass': 'drawer-content drawer-content-left',
    'innerClass': 'drawer-inner-content drawer-inner-content-fit',
    'snapPoints': [
      'fit',
    ],
  },
  {
    'title': 'RTL Right Drawer',
    'side': 'right',
    'enableRTL': true,
    'description': 'This drawer uses side="right" with enableRTL.',
    'note':
      'Physical right stays right, while the Sheet viewport direction becomes RTL.',
    'contentClass': 'drawer-content drawer-content-right',
    'innerClass': 'drawer-inner-content drawer-inner-content-percent',
    'snapPoints': [
      '72%',
    ],
  },
]

example(root => {
  const buttons = view('button-group')
  append(
    root,
    text('title-text', 'Directional Sheet'),
    text(
      'subtitle-text',
      'Left and right are physical sides. Start and end are logical sides that can flip with enableRTL.',
    ),
    buttons,
  )
  const sheets = drawers.map(({ title, description, note, ...options }) => {
    const sheet = panel(root, {
      ...options,
      nodes: [
        view(
          'drawer-panel',
          text('header-text', title),
          text('info-text', description),
          text('info-text', note),
          closeButton('Close Drawer', () => sheet.close()),
        ),
      ],
    })
    append(buttons, trigger('Open ' + title, sheet.open))
    return sheet
  })
  for (const side of ['top', 'bottom']) {
    const top = side === 'top'
    const title = top ? 'Top Sheet' : 'Bottom Sheet'
    const copy = top
      ? 'This sheet uses side="top". Its fit snap point resolves from measured height.'
      : 'This sheet uses the default bottom side. Its fit snap point resolves from measured height.'
    const sheet = panel(root, {
      side,
      snapPoints: ['fit'],
      contentClass: side + '-sheet-shell',
      innerClass: side + '-sheet-content',
      nodes: [
        top ? null : view('bottom-sheet-handle'),
        view(
          side + '-sheet-panel',
          text('header-text', title),
          text('info-text', copy),
          closeButton('Close ' + title, () => sheet.close()),
        ),
      ],
    })
    append(buttons, trigger('Open ' + title, sheet.open))
    sheets.push(sheet)
  }
  return disposeTogether(...sheets)
})
