// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Sheet/shared/ActionButton/index.css'
import '../../../../apps/examples/Sheet/shared/SnapButton/index.css'
import '../../../../apps/examples/Sheet/shared/TriggerButton/index.css'
import '../../../../apps/examples/Sheet/shared/base.css'
import '../../../../apps/examples/Sheet/AutoHeight/index.css'
import { closeButton, panel, snap, trigger } from './shared/demo.js'
import { disposeTogether } from '../../examples/shared/demo.js'
import { append, detail, listen, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  append(
    root,
    text('title-text', 'Sheet Auto Height'),
    view(
      'button-group',
      trigger('Open Fit Sheet', () => fit.open()),
      trigger('Open Fit + 80% Sheet', () => mixed.open()),
    ),
  )
  const options = {
    innerClass: 'sheet-inner-content fit-inner-content',
    positionerStyle: 'width:100%;height:100%',
  }
  const fit = panel(root, {
    ...options,
    snapPoints: ['fit'],
    nodes: [
      view('sheet-handle'),
      view(
        'control-panel',
        text('header-text', 'Fit Sheet with Long Content'),
        text('info-text', 'snapPoints=["fit"]'),
        text(
          'info-text',
          'The Sheet component supports autoHeight mode, where the height is dynamically calculated based on its content. '
            .repeat(10),
        ),
        closeButton('Close via Ref', () => fit.close()),
      ),
    ],
  })
  const mixed = panel(root, {
    ...options,
    snapPoints: ['fit', '80%'],
    nodes: [
      view('sheet-handle'),
      view(
        'control-panel',
        text('header-text', 'Fit Sheet with Percent Snap'),
        text('info-text', 'snapPoints=["fit", "80%"]'),
        view(
          'fit-actions',
          snap('Snap to fit', () => mixed.snapTo(0)),
          snap('Snap to 80%', () => mixed.snapTo(1)),
        ),
      ),
    ],
  })
  return disposeTogether(
    fit,
    mixed,
    listen(root, 'layoutchange', e => {
      const { width, height } = detail(e)
      if (width > 0 && height > 0) {
        for (const sheet of [fit, mixed]) {
          sheet.setPositioner(
            'width:' + width + 'px;height:' + height + 'px',
            height,
          )
        }
      }
    }),
  )
})
