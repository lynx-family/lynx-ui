// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { keyboardTrigger } from '../input/examples.js'
import { createInput } from '../input/index.js'
import { listen, variants, view } from '../shared/elements.js'
import {
  jsx,
  provide,
  raw,
  sync,
  useControl,
  useLatest,
  useState,
} from '../shared/fixtures/jsx.js'

const field = {}
export function InputOTPSlot(p) {
  const state = field.current
  const char = state.value[p.index] ?? ''
  const focused = state.focused
    && Math.min(state.value.length, state.length - 1) === p.index
  const attrs = { index: p.index, char, filled: !!char, focused }
  let content = null
  if (typeof p.children === 'function') content = p.children(attrs)
  else if (char) content = jsx('text', { className: 'slot-character' }, char)
  else if (focused) content = jsx('view', { className: 'caret' })
  return jsx('view', {
    className: p.className + (focused ? ' ui-focused' : '')
      + (char ? ' ui-filled' : ''),
  }, content)
}
export function InputOTP(p) {
  const trigger = keyboardTrigger.current
  const [internal, change] = useState(p.defaultValue ?? '')
  const [focused, focus] = useState(false)
  const { length = 6, inputType = 'numeric', value = internal } = p
  const state = useLatest(p)
  const model = {
    value,
    focused,
    length,
    inputType,
    complete: value.length === length,
  }
  const content = provide(
    field,
    model,
    typeof p.children === 'function' ? p.children(model) : p.children,
  ).map(n => n.element)
  const control = useControl(
    () => {
      const element = view(p.className)
      const input = createInput({
        maxLength: length,
        disabled: p.disabled,
        value,
        type: inputType === 'numeric' ? 'number' : 'text',
        style:
          'position:absolute;left:0;top:0;width:100%;height:100%;opacity:0',
        onInput: next => {
          const val = next.slice(0, length)
          change(val)
          state.current.onChange?.(val)
          if (val.length === length) state.current.onComplete?.(val)
        },
        onFocus: () => {
          focus(true)
          trigger?.focus()
        },
        onBlur: () => {
          focus(false)
          trigger?.blur()
        },
      })
      const off = listen(element, 'tap', () => {
        if (!p.disabled) input.focus()
      })
      const timer = p.autoFocus ? setTimeout(input.focus, 32) : undefined
      return {
        ...input,
        element,
        children: [],
        input: input.element,
        destroy() {
          if (timer != null) clearTimeout(timer)
          input.destroy()
          off()
        },
      }
    },
    [length, p.disabled, inputType],
    p.ref,
  )
  control.setValue(value)
  variants(control.element, p.className, { focused, disabled: p.disabled })
  const children = [...content, control.input]
  sync(control.element, control.children, children)
  control.children = children
  return raw(control.element)
}
