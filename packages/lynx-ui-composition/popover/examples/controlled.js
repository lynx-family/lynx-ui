// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Popover/shared/OptionsMenu/index.css'
import '../../../../apps/examples/Popover/shared/EllipsisIcon/index.css'
import '../../../../apps/examples/Popover/shared/base.css'
import '../../../../apps/examples/Popover/Controlled/index.css'
import { anchorSlot, ellipsis, menuContent } from './shared/demo.js'
import { disposeTogether } from '../../examples/shared/demo.js'
import { append, flush, setText, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createPopover } from '../index.js'

example(root => {
  const slot = anchorSlot()
  const label = text(
    'info-panel-text',
    'Visible changed to true in every 2000ms',
  )
  append(root, view('info-panel', label, slot))
  const menu = createPopover(slot, {
    show: true,
    anchor: ellipsis(),
    content: menuContent('Moments persist. Actions are transient.'),
    gap: 12,
    fixed: true,
    arrowSize: 0,
  })
  const timer = setInterval(() => {
    menu.update({ show: !menu.isOpen() })
    setText(label, 'Visible changed to ' + menu.isOpen() + ' in every 2000ms')
    flush()
  }, 2000)
  return disposeTogether(() => clearInterval(timer), menu)
})
