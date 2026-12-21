// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { otpEditor, otpFormat } from './field.js'
import {
  append,
  flush,
  listen,
  setText,
  styled,
  text,
  variants,
  view,
} from '../shared/elements.js'

export function createInputOTP(
  {
    length = 6,
    className,
    slotClass,
    defaultValue = '',
    value: controlledValue,
    inputType = 'numeric',
    invalid = false,
    disabled,
    autoFocus,
    mask,
    onFocus,
    onBlur,
    renderSlots,
    onChange,
    onComplete,
  },
) {
  const format = otpFormat(length, inputType)
  length = format.length
  const controlled = controlledValue !== undefined
  let value = format.normalize(controlledValue ?? defaultValue)
  const element = view(className)
  let focused = false
  const updateSlots = renderSlots?.(element, length) ?? defaultSlots()
  function defaultSlots() {
    const slots = Array.from({ length }, () => {
      const character = text('', '')
      const caret = styled(view(''), 'position:absolute')
      const slot = view(slotClass, character, caret)
      append(element, slot)
      return { slot, character, caret }
    })
    return ({ value, focused, complete }) => {
      slots.forEach(({ slot, character, caret }, i) => {
        const active = focused && !disabled && i === value.length
        variants(slot, slotClass, {
          focused: active,
          filled: i < value.length,
          complete,
          disabled,
          invalid,
        })
        setText(character, value[i] ? mask || value[i] : '')
        styled(
          caret,
          'position:absolute;visibility:'
            + (active && i === value.length ? 'visible' : 'hidden'),
        )
      })
    }
  }
  function paint() {
    const complete = value.length === length
    variants(element, className, { disabled, focused, invalid, complete })
    updateSlots({ value, focused, complete, disabled, invalid, inputType })
  }
  function setFocus(next) {
    focused = next
    paint()
    if (next) onFocus?.(value)
    else onBlur?.(value)
    flush()
  }
  const input = otpEditor(format, {
    inputType,
    value,
    disabled,
    onFocus: () => setFocus(true),
    onBlur: () => setFocus(false),
    controlled,
    onChange(next) {
      if (!controlled) {
        value = next
        paint()
      }
      onChange?.(next)
      flush()
    },
    onComplete,
  })
  append(element, input.element)
  paint()
  const stop = listen(element, 'tap', () => {
    if (!disabled) input.focus()
  })
  const timer = autoFocus && !disabled ? setTimeout(input.focus, 32) : undefined
  return {
    element,
    focus: input.focus,
    blur: input.blur,
    getValue: input.getValue,
    clear: input.clear,
    setValue: input.setValue,
    // Accept an owner update without emitting a second change request.
    syncValue(next) {
      input.sync(next)
      value = input.getValue()
      paint()
      flush()
    },
    destroy() {
      if (timer !== undefined) clearTimeout(timer)
      stop()
      input.destroy()
    },
  }
}
