// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { append, flush, view } from '../shared/elements.js'
import { toggle } from '../shared/toggle.js'

export function createRadioGroup(
  {
    items,
    value,
    defaultValue,
    disabled,
    className,
    renderItem,
    onValueChange,
  },
) {
  const element = view(className)
  let selected = value ?? defaultValue
  function select(next) {
    if (selected === next) return
    selected = next
    controls.forEach((control, index) =>
      control.setChecked(items[index].value === selected, false)
    )
    flush()
  }
  const controls = items.map(item => {
    const { indicatorClass, mark } = item
    const radio = toggle(
      {
        ...item,
        disabled: disabled || item.disabled,
        checked: item.value === selected,
        onChange() {
          if (selected === item.value) return
          if (value === undefined) select(item.value)
          onValueChange?.(item.value)
        },
      },
      'radio',
      [{
        element: view(indicatorClass, mark),
        className: indicatorClass,
        mark,
      }],
    )
    append(
      element,
      renderItem ? renderItem(item, radio.element) : radio.element,
    )
    return radio
  })
  return {
    element,
    select,
    getValue: () => selected,
    destroy: () => controls.forEach(control => control.destroy()),
  }
}
