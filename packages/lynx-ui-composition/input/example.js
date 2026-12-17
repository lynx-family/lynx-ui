// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../apps/examples/Input/Basic/index.css'
import { append, text, view } from '../shared/elements.js'
import { canvas, example } from '../shared/example.js'

import { createInput, createTextArea } from './index.js'

example(root => {
  function field(label, options) {
    const input = createInput({
      className: 'input',
      placeholder: label,
      ...options,
    })
    return view('field', text('label', label), input.element)
  }
  let value = 'controlledValue'
  append(
    canvas(root, 'rose'),
    view(
      'section',
      text('title', 'Input'),
      field('Basic', { placeholder: 'Type here' }),
      field('Uncontrolled', { defaultValue: 'demo-uncontrolledValue' }),
      field('Controlled', {
        value,
        onInput: next => {
          value = next
        },
      }),
    ),
    view(
      'section',
      text('title', 'TextArea'),
      view(
        'textarea-wrap',
        createTextArea({
          className: 'textarea',
          placeholder: 'Write something...',
        }).element,
      ),
    ),
  )
})
