// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Switch/BasicTailwind/index.css'
import { cardClass, styledSwitch } from './shared/demo.js'
import { disposeTogether } from '../../examples/shared/demo.js'
import { append, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  __SetClasses(
    root,
    'lunaris-dark luna-gradient-berry size-full flex flex-col justify-center px-[48px] py-[72px]',
  )
  const a = styledSwitch()
  const b = styledSwitch({
    checked: true,
    onChange: next => b.setChecked(next),
  })
  const c = styledSwitch({ disabled: true, defaultChecked: true })
  function row(control, label, disabled = false) {
    return view(
      'flex flex-col gap-[10px]',
      view(
        'flex flex-row items-center justify-start gap-[16px] w-full'
          + (disabled ? ' shadow' : ''),
        control.element,
        text('text-lg text-content-2' + (disabled ? ' opacity-40' : ''), label),
      ),
    )
  }
  append(
    root,
    view(
      cardClass,
      row(a, 'Uncontrolled'),
      row(b, 'Controlled'),
      row(c, 'Disabled', true),
    ),
  )
  return disposeTogether(a, b, c)
})
