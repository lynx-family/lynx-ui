// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Popover/CustomArrow/index.css'
import { anchorSlot, openMenu } from './shared/demo.js'
import { append, styled, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  __SetClasses(root, 'demo-container')
  const holder = anchorSlot()
  append(root, holder)
  const content = view(
    'popover-positioner ui-open',
    view(
      'popover-content',
      styled(text('', 'Popover Content'), 'word-break:normal'),
    ),
  )
  const arrow = styled(
    view(''),
    'position:absolute;right:100%;top:50%;margin-top:-15px;width:20px;height:30px;background:linear-gradient(180deg,red 0%,PeachPuff 100%)',
  )
  append(content, arrow)
  return openMenu(holder, content, {
    trigger: view('trigger', text('', 'Click me to show Popover')),
    position: 'right',
    gap: 25,
    show: false,
    fixed: false,
  })
})
