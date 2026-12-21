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
    multiline ? 'textarea' : 'input',
    pageId(),
  )
  let value = options.value ?? options.defaultValue ?? ''
  if (className) __SetClasses(element, className)
  styled(element, style)
  attributes(element, {
    placeholder,
    type,
    maxlength: maxLength,
    'input-filter': options.inputFilter,
    disabled,
    readonly: disabled,
    'ignore-focus': true,
  })
  function invoke(method, params = {}) {
    __InvokeUIMethod(element, method, params, () => {})
  }
  // The native input is not ready for UI methods until its first layout.
  let ready = false
  let pending = value !== ''
  let revision = 0
  function write() {
    const token = ++revision
    __InvokeUIMethod(element, 'setValue', { value }, result => {
      if (token === revision && result.code === 0) pending = false
    })
  }
  function setValue(next) {
    if (next === value && !pending) {
      revision++
      return
    }
    value = next
    pending = true
    if (ready) write()
  }
  const init = listen(element, 'layoutchange', () => {
    init()
    ready = true
    if (pending) write()
  })
  const off = [
    init,
    listen(element, 'input', event => {
      const data = detail(event)
      if (disabled) {
        pending = true
        if (ready) write()
        return
      }
      revision++
      pending = false
      const previous = value
      value = data.value
      const token = revision
      onInput?.(value, data)
      // A controlled caller accepts or transforms the edit through setValue.
      if (options.value !== undefined && token === revision) setValue(previous)
    }),
    listen(element, 'focus', () => onFocus?.(value)),
    listen(element, 'blur', () => onBlur?.(value)),
    listen(element, 'confirm', () => onConfirm?.(value)),
  ]
  return {
    element,
    setValue,
    getValue: () => value,
    focus: () => {
      if (!disabled) invoke('focus')
    },
    blur: () => invoke('blur'),
    destroy: () => off.forEach(stop => stop()),
  }
}

export function createTextArea(options) {
  return createInput({ ...options, multiline: true })
}
