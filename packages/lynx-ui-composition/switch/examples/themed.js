// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Switch/Themed/index.css'
import { cardClass, styledSwitch } from './shared/demo.js'
import { disposeTogether } from '../../examples/shared/demo.js'
import { append, flush, setText, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  const card = view(
    cardClass,
    text('text-lg text-content-2', 'Theme Switching'),
  )
  append(root, card)
  const inner = view('')
  function theme(scope, classes, outer) {
    const label = text('text-base text-content-2', '')
    const disabled = styledSwitch({ disabled: true, checked: outer })
    const control = styledSwitch({ defaultChecked: outer, onChange: update })
    function update(value) {
      const name = value === outer ? 'lunaris-dark' : 'lunaris-light'
      __SetClasses(scope, classes + ' ' + name)
      setText(label, name)
      disabled.setChecked(value, false)
      flush()
    }
    update(outer)
    const row = 'flex flex-row items-center gap-[16px] w-full'
    const parent = outer ? card : inner
    append(
      parent,
      view(row + (outer ? '' : ' pt-[8px]'), control.element, label),
      outer ? inner : null,
      view(
        row + ' pt-[8px]',
        disabled.element,
        text('text-base text-content-2 opacity-50', 'Disabled'),
      ),
    )
    return disposeTogether(control, disabled)
  }
  const outside = theme(
    root,
    'size-full flex flex-col justify-center px-[48px] py-[72px] luna-gradient-berry',
    true,
  )
  const inside = theme(
    inner,
    'flex flex-col mt-[16px] gap-[10px] py-[16px] px-[16px] rounded-[16px] overflow-hidden bg-canvas border border-line',
    false,
  )
  return disposeTogether(outside, inside)
})
