// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  attributes,
  detail,
  listen,
  pageId,
  styled,
} from '../shared/elements.js'

export function createInput(options = {}) {
  const {
    multiline,
    placeholder,
    type,
    maxLength,
    disabled,
    className,
    style,
    onInput,
    onFocus,
    onBlur,
    onConfirm,
  } = options
  const element = __CreateElement(
    multiline ? 'x-textarea-ng' : 'x-input-ng',
    pageId(),
  )
  let value = options.value ?? options.defaultValue ?? ''
  if (className) __SetClasses(element, className)
  styled(element, style)
  attributes(element, {
    placeholder,
    type,
    maxlength: maxLength,
    readonly: disabled,
    'ignore-focus': true,
  })
  function invoke(method, params = {}) {
    __InvokeUIMethod(element, method, params, () => {})
  }
  function setValue(next) {
    if (next === value) return
    value = next
    invoke('setValue', { value })
  }
  const off = [
    listen(element, 'input', event => {
      const data = detail(event)
      value = data.value
      onInput?.(value, data)
    }),
    listen(element, 'focus', () => onFocus?.(value)),
    listen(element, 'blur', () => onBlur?.(value)),
    listen(element, 'confirm', () => onConfirm?.(value)),
  ]
  if (value) {
    const init = listen(element, 'layoutchange', () => {
      init()
      invoke('setValue', { value })
    })
    off.push(init)
  }
  return {
    element,
    setValue,
    getValue: () => value,
    focus: () => invoke('focus'),
    blur: () => invoke('blur'),
    destroy: () => off.forEach(stop => stop()),
  }
}

export function createTextArea(options) {
  return createInput({ ...options, multiline: true })
}
