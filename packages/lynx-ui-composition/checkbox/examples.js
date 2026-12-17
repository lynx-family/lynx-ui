// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { one, raw, useControl, useLatest } from '../shared/fixtures/jsx.js'

import { createCheckbox } from './index.js'

export const CheckboxIndicator = 'checkbox-indicator'
export function Checkbox(p) {
  const state = useLatest(p)
  const indicator = p.children.props
  const mark = one(indicator.children)
  const checked = p.indeterminate ? 'indeterminate' : p.checked
  const box = useControl(
    () =>
      createCheckbox({
        ...p,
        checked,
        mark,
        indicatorClass: indicator.className,
        hitSlop: p.checkboxProps,
        onChange: value => state.current.onChange?.(value),
      }),
    [mark, p.disabled],
  )
  if (checked !== undefined) box.setChecked(checked, false)
  return raw(box.element)
}
