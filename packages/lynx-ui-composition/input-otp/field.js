// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { createInput } from '../input/index.js'

const filters = {
  numeric: '0-9',
  alphabetic: 'A-Za-z',
  alphanumeric: 'A-Za-z0-9',
}

export function otpFormat(length, type = 'numeric') {
  const size = Number.isInteger(length) && length > 0 ? length : 6
  const allowed = filters[type] ?? filters.numeric
  const invalid = new RegExp('[^' + allowed + ']', 'g')
  return {
    length: size,
    filter: '[' + allowed + ']',
    normalize: value => value.replace(invalid, '').slice(0, size),
  }
}

// The standalone and JSX controls share one native editor. Keep external
// value updates separate from user edits so rendering never emits changes.
export function otpEditor(format, options) {
  const { length, filter, normalize } = format
  let value = normalize(options.value ?? '')
  const input = createInput({
    defaultValue: value,
    type: options.inputType === 'numeric' ? 'number' : 'text',
    maxLength: length,
    inputFilter: filter,
    disabled: options.disabled,
    style: 'position:absolute;left:0;top:0;width:100%;height:100%;opacity:0',
    onFocus: options.onFocus,
    onBlur: options.onBlur,
    onInput: raw => options.disabled ? input.setValue(value) : setValue(raw),
  })
  function sync(raw) {
    value = normalize(raw)
    input.setValue(value)
  }
  function setValue(raw) {
    const previous = value
    sync(raw)
    const next = value
    if (next === previous) return
    options.onChange?.(next)
    if (next.length === length && previous.length < length) {
      options.onComplete?.(next)
    }
  }
  return {
    ...input,
    sync,
    setValue,
    clear: () => setValue(''),
    getValue: () => value,
  }
}
