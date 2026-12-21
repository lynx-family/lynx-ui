// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { replaceChildren } from '../../../examples/shared/demo.js'
import {
  append,
  setText,
  text,
  variants,
  view,
} from '../../../shared/elements.js'
import { createInputOTP } from '../../index.js'

// Keep the native editor mounted while the visible slots change.
export function codeField({ grouped, masked, showState, ...options } = {}) {
  return createInputOTP({
    className: 'otp-field',
    ...options,
    renderSlots(element, length) {
      const row = showState ? view('otp-field slot-row') : element
      const meta = showState ? text('render-meta', '') : null
      if (showState) append(element, row, meta)
      const slots = Array.from({ length }, (_, index) => {
        if (grouped && index > 0 && index % 2 === 0) {
          append(row, text('separator', '-'))
        }
        const slot = view('otp-slot')
        append(row, slot)
        return slot
      })
      return ({ value, focused, complete, disabled, invalid, inputType }) => {
        slots.forEach((slot, index) => {
          const active = focused && !disabled && index === value.length
          const char = value[index]
          variants(slot, 'otp-slot', {
            focused: active,
            filled: !!char,
            complete,
            disabled,
            invalid,
          })
          let node
          if (char) node = text('slot-character', masked ? '•' : char)
          else if (active && !masked) node = view('caret')
          else if (showState) node = text('slot-placeholder', index + 1)
          replaceChildren(slot, node)
        })
        if (meta) {
          setText(
            meta,
            value.length + '/' + length + ' · ' + inputType + ' · '
              + (focused ? 'focused' : 'blurred') + ' · '
              + (complete ? 'complete' : 'incomplete'),
          )
        }
      }
    },
  })
}
