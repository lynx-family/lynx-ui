// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Checkbox/shared/Checkmark/index.css'
import '../../../../apps/examples/Checkbox/Indeterminate/index.css'
import { hitSlop } from '../../../../apps/examples/Checkbox/shared/hitSlop.ts'
import { disposeTogether } from '../../examples/shared/demo.js'
import { append, flush, text, view } from '../../shared/elements.js'
import { canvas, example } from '../../shared/example.js'
import { createCheckbox } from '../index.js'

example(root => {
  const fruits = ['Apple', 'Banana', 'Orange']
  const mark = view('indeterminate-mark')
  const options = {
    className: 'checkbox',
    indicatorClass: 'checkbox-indicator',
    hitSlop,
  }
  const all = createCheckbox({
    ...options,
    mark,
    checked: 'indeterminate',
    onChange(next) {
      for (const box of boxes) box.setChecked(next, false)
      update()
    },
  })
  function update() {
    const count = boxes.filter(box => box.isChecked()).length
    const partial = count > 0 && count < boxes.length
    __SetClasses(mark, partial ? 'indeterminate-mark' : 'checkmark')
    all.setChecked(partial ? 'indeterminate' : count === boxes.length)
    flush()
  }
  const boxes = fruits.map((label, i) =>
    createCheckbox({
      ...options,
      label,
      mark: view('checkmark'),
      defaultChecked: i === 0,
      onChange: update,
    })
  )
  const row = (control, label) =>
    view('row', control.element, text('label', label))
  append(
    canvas(root, 'ocean'),
    view(
      'section',
      text('title', 'Indeterminate'),
      row(all, 'Select All'),
      view('fruits', ...boxes.map((box, i) => row(box, fruits[i]))),
    ),
  )
  return disposeTogether(all, ...boxes)
})
