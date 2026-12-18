// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { otpEditor, otpFormat } from './field.js'
import { keyboardTrigger } from '../input/examples.js'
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
    && !state.disabled && state.value.length === p.index
  const { complete, disabled, invalid } = state
  const attrs = {
    index: p.index,
    char,
    filled: !!char,
    focused,
    complete,
    disabled,
    invalid,
  }
  let content = null
  if (typeof p.children === 'function') content = p.children(attrs)
  else if (char) content = jsx('text', { className: 'slot-character' }, char)
  else if (focused) content = jsx('view', { className: 'caret' })
  return jsx('view', {
    className: (p.className ?? '') + (focused ? ' ui-focused' : '')
      + (char ? ' ui-filled' : '') + (complete ? ' ui-complete' : '')
      + (disabled ? ' ui-disabled' : '') + (invalid ? ' ui-invalid' : ''),
  }, content)
}
export function InputOTP(p) {
  const trigger = keyboardTrigger.current
  const [internal, change] = useState(p.defaultValue ?? '')
  const [focused, focus] = useState(false)
  const { inputType = 'numeric', invalid = false, disabled = false } = p
  const format = otpFormat(p.length, inputType)
  const { length } = format
  const value = format.normalize(p.value ?? internal)
  const state = useLatest(p)
  const model = {
    value,
    focused,
    length,
    inputType,
    complete: value.length === length,
    disabled,
    invalid,
  }
  const content = provide(
    field,
    model,
    typeof p.children === 'function' ? p.children(model) : p.children,
  ).map(n => n.element)
  const control = useControl(
    () => {
      const element = view(p.className)
      const input = otpEditor(format, {
        value,
        inputType,
        disabled,
        onChange(next) {
          change(next)
          state.current.onChange?.(next)
        },
        onComplete: next => state.current.onComplete?.(next),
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
      const timer = p.autoFocus && !disabled
        ? setTimeout(input.focus, 32)
        : undefined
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
  control.sync(value)
  variants(control.element, p.className, {
    focused,
    disabled,
    invalid,
    complete: model.complete,
  })
  const children = [...content, control.input]
  sync(control.element, control.children, children)
  control.children = children
  return raw(control.element)
}
