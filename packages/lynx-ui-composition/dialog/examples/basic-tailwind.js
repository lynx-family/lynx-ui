// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Dialog/BasicTailwind/index.css'
import { append, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createDialog } from '../index.js'

example(root => {
  __SetClasses(
    root,
    'lunaris-dark bg-primary-muted size-full flex flex-col items-center justify-center',
  )
  const trigger = view(
    'w-[240px] h-[48px] flex justify-center items-center rounded-full bg-neutral active:bg-neutral-2 transition-colors',
    text('text-neutral-content font-semibold text-base', 'Show Dialog'),
  )
  const close = view(
    'w-4/5 h-[48px] flex justify-center items-center rounded-full bg-primary ui-active:bg-primary-2 transition-colors',
    text('text-primary-content font-semibold text-base', 'Proceed'),
  )
  const fade =
    'ui-open:opacity-100 ui-closed:opacity-0 transition-opacity duration-200 ease-[cubic-bezier(0.22,0.61,0.36,1)]'
  const contentClass =
    'w-full flex flex-col items-center p-[24px] rounded-[24px] bg-canvas border-line border '
    + fade
  const content = view(
    contentClass,
    view(
      'w-full h-[250px] flex flex-col items-start justify-center px-[32px] gap-[12px]',
      text('text-content text-lg font-semibold', 'Step into the next phase'),
      text(
        'text-content-muted text-base',
        'This action will shift your current state. Nothing drastic, just a subtle drift, like moonlight sliding across a quiet surface.',
      ),
    ),
    close,
  )
  const holder = view('')
  append(root, trigger, holder)
  return createDialog(holder, {
    show: true,
    trigger,
    close,
    content,
    contentClass,
    className:
      'absolute size-full flex flex-col items-center justify-center px-[24px] overflow-hidden',
    backdropClass: 'bg-backdrop ' + fade,
  })
})
