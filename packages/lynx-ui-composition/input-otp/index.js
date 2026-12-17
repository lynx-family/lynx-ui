// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { createInput } from '../input/index.js'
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
    value = '',
    disabled,
    autoFocus,
    mask,
    onChange,
    onComplete,
  },
) {
  value = value.slice(0, length)
  const element = view(className)
  let focused = false
  const slots = Array.from({ length }, () => {
    const character = text('', '')
    const caret = styled(view(''), 'position:absolute')
    const slot = view(slotClass, character, caret)
    append(element, slot)
    return { slot, character, caret }
  })
  function paint() {
    variants(element, className, { disabled, focused })
    slots.forEach(({ slot, character, caret }, i) => {
      const active = focused && i === Math.min(value.length, length - 1)
      variants(slot, slotClass, { focused: active, filled: i < value.length })
      setText(character, value[i] ? mask || value[i] : '')
      styled(
        caret,
        'position:absolute;visibility:'
          + (active && i === value.length ? 'visible' : 'hidden'),
      )
    })
  }
  function setFocus(next) {
    focused = next
    paint()
    flush()
  }
  const input = createInput({
    maxLength: length,
    value,
    disabled,
    style: 'position:absolute;left:0;top:0;width:100%;height:100%;opacity:0',
    onFocus: () => setFocus(true),
    onBlur: () => setFocus(false),
    onInput(next) {
      if (next === value) return
      value = next.slice(0, length)
      paint()
      onChange?.(value)
      if (value.length === length) onComplete?.(value)
      flush()
    },
  })
  append(element, input.element)
  paint()
  const stop = listen(element, 'tap', () => {
    if (!disabled) input.focus()
  })
  const timer = autoFocus && !disabled ? setTimeout(input.focus, 32) : undefined
  return {
    ...input,
    element,
    setValue(next) {
      value = next.slice(0, length)
      input.setValue(value)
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
