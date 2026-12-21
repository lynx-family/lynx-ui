// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Popover/shared/OptionsMenu/index.css'
import '../../../../apps/examples/Popover/shared/EllipsisIcon/index.css'
import '../../../../apps/examples/Popover/BasicTailwind/index.css'
import { anchorSlot, openMenu, optionsMenu } from './shared/demo.js'
import { append, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  __SetClasses(
    root,
    'lunaris-dark size-full pb-[160px] px-[48px] flex flex-col justify-center items-center bg-primary-muted',
  )
  const holder = anchorSlot()
  append(root, holder)
  const trigger = view(
    'trigger w-[168px] h-[48px] self-end flex flex-col justify-center items-center bg-primary rounded-[24px] transition-all ui-active:bg-primary-2',
    text('text-primary-content font-semibold text-base', 'Show Popover'),
  )
  const content = view(
    'w-max h-max ui-open',
    view(
      'flex flex-col items-start justify-start w-[264px] min-h-[192px] h-auto px-[36px] py-[24px] gap-[12px] rounded-[24px] bg-canvas shadow-lg ui-open:animate-popover-in ui-closed:animate-popover-out origin-top-right',
      optionsMenu(),
    ),
  )
  return openMenu(holder, content, { trigger, alignment: 'end', show: false })
})
