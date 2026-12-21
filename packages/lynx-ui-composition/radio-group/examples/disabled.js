// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/RadioGroup/Disabled/index.css'
import { hitSlop } from '../../../../apps/examples/RadioGroup/shared/hitSlop.ts'
import { createButton } from '../../button/index.js'
import { replaceChildren } from '../../examples/shared/demo.js'
import {
  append,
  flush,
  setText,
  styled,
  text,
  view,
} from '../../shared/elements.js'
import { canvas, example } from '../../shared/example.js'
import { createRadioGroup } from '../index.js'

example(root => {
  const card = canvas(root, 'rose')
  const status = text('label', 'Status: Enabled')
  const selected = text('label', 'Selected Value: Dawn')
  const slot = view('section')
  const toggleLabel = text('button-text', 'Disable group')
  let disabled = false
  let group
  function mount(value) {
    group?.destroy()
    group = createRadioGroup({
      className: 'radio-group-root',
      defaultValue: value,
      disabled,
      items: ['Dawn', 'Bloom', 'Glow', 'Fade', 'Rest'].map(value => ({
        value,
        disabled: value === 'Glow',
        className: 'radio-item',
        indicatorClass: 'radio-indicator',
        mark: view('radio-indicator-dot'),
        hitSlop,
      })),
      renderItem: (item, node) =>
        styled(
          view(
            'radio-option',
            node,
            text(
              disabled || item.disabled ? 'label disabled' : 'label',
              item.value + (item.value === 'Glow' ? ' (disabled)' : ''),
            ),
          ),
          'overflow:visible',
        ),
      onValueChange(next) {
        setText(selected, 'Selected Value: ' + next)
        flush()
      },
    })
    replaceChildren(slot, group.element)
  }
  mount('Dawn')
  append(
    card,
    view('section', status, selected),
    slot,
    view(
      'section',
      createButton({
        className: 'button',
        content: toggleLabel,
        onClick() {
          disabled = !disabled
          setText(status, disabled ? 'Status: Disabled' : 'Status: Enabled')
          setText(toggleLabel, disabled ? 'Enable group' : 'Disable group')
          mount(group.getValue())
          flush()
        },
      }),
    ),
  )
  return { destroy: () => group.destroy() }
})
