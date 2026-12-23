// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/RadioGroup/Basic/index.css'
import { hitSlop } from '../../../../apps/examples/RadioGroup/shared/hitSlop.ts'
import { append, styled, text, view } from '../../shared/elements.js'
import { canvas, example } from '../../shared/example.js'
import { createRadioGroup } from '../index.js'

example(root => {
  const group = createRadioGroup({
    className: 'radio-group-root',
    value: 'lunaris-dark',
    items: ['lunaris-dark', 'lunaris-light', 'luna-dark', 'luna-light'].map(
      value => ({
        value,
        label: value,
        hitSlop,
        className: 'radio-item',
        indicatorClass: 'radio-indicator',
        mark: view('radio-indicator-dot'),
      }),
    ),
    renderItem: (item, node) =>
      styled(
        view('radio-option', node, text('label', item.value)),
        'overflow:visible',
      ),
    onValueChange(value) {
      __SetClasses(root, 'demo-container luna-gradient-rose ' + value)
      group.select(value)
    },
  })
  append(canvas(root, 'rose'), group.element)
  return group
})
