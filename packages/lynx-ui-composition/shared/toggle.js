// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { attributes, flush, styled, variants, view } from './elements.js'
import { press } from './press.js'

// Both the indicator and the control reflect the same press and selection state.
export function toggle(options, role, parts) {
  const {
    checked,
    defaultChecked = false,
    disabled,
    className,
    style,
    onChange,
    content,
    hitSlop,
  } = options
  const element = styled(
    view(className, ...parts.map(p => p.element), content),
    style,
  )
  attributes(element, hitSlop ?? {})
  let value = checked ?? defaultChecked
  let active = false
  function paint() {
    const states = {
      active,
      checked: value === true,
      indeterminate: value === 'indeterminate',
      disabled,
    }
    variants(element, className, states)
    __SetAttribute(element, 'accessibility-value', String(value))
    for (const part of parts) {
      variants(part.element, part.className, states)
      if (part.mark) {
        if (value === false && __GetChildren(part.element).length > 0) {
          __RemoveElement(part.element, part.mark)
        }
        if (value !== false && __GetChildren(part.element).length === 0) {
          __AppendElement(part.element, part.mark)
        }
      }
    }
  }
  function setChecked(next, commit = true) {
    if (value === next) return
    value = next
    paint()
    if (commit) flush()
  }
  const stop = press(element, {
    ...options,
    role,
    onClick() {
      const next = role === 'radio' || value !== true
      if (checked === undefined) setChecked(next)
      onChange?.(next)
    },
  }, pressed => {
    active = pressed
    paint()
  })
  function destroy() {
    stop()
    for (const part of parts) {
      if (part.mark && __GetChildren(part.element).length > 0) {
        __RemoveElement(part.element, part.mark)
      }
    }
  }
  return { element, setChecked, isChecked: () => value, destroy }
}
