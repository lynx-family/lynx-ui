// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { view } from '../shared/elements.js'
import { one, provide, raw, useControl } from '../shared/fixtures/jsx.js'
import { toggle } from '../shared/toggle.js'

const group = {}
export const RadioIndicator = 'view'
export function RadioGroupRoot(p) {
  return provide(group, p, p.children)
}
export function Radio(p) {
  const { value, disabled, onValueChange } = group.current
  const indicator = p.children.props
  const mark = one(indicator.children)
  const checked = value === p.value
  const item = useControl(
    () =>
      toggle(
        {
          ...p,
          checked,
          hitSlop: p.radioProps,
          disabled: disabled || p.disabled,
          onChange: () => onValueChange(p.value),
        },
        'radio',
        [{
          element: view(indicator.className, mark),
          className: indicator.className,
          mark,
        }],
      ),
    [disabled, p.disabled],
  )
  item.setChecked(checked, false)
  return raw(item.element)
}
