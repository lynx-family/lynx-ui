// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Input/KeyboardAwareView/index.css'
import { append, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createInput, createTextArea } from '../index.js'
import { keyboardPage } from './shared/responder.js'

example(root => {
  __SetClasses(root, 'container lunaris-dark luna-gradient-rose')
  const page = keyboardPage(root, { className: 'canvas', height: 'auto' })
  const subtitle = append(
    text('subtitle', 'Type '),
    text('code', 'next'),
    __CreateRawText(' to jump focus.'),
  )
  let last
  function input(label, placeholder, focusOnNext) {
    return page.field(events => {
      const editor = createInput({
        ...events,
        className: 'input',
        placeholder,
        onInput(value) {
          if (focusOnNext && value === 'next') last.focus()
        },
      })
      if (!focusOnNext) last = editor
      return view('card', text('label', label), page.use(editor))
    })
  }
  return page.finish(
    view('section', text('title', 'Keyboard Aware'), subtitle),
    input('Input 0', 'inputId: \'input0\'', true),
    input('Input 1', 'Type \'next\' to focus input2', true),
    input('Input 2', 'Input', false),
    page.field(events =>
      view(
        'card',
        text('label', 'TextArea'),
        view(
          'textarea-wrap',
          page.use(
            createTextArea({
              ...events,
              className: 'textarea',
              placeholder: 'Write something...',
            }),
          ),
        ),
      )
    ),
  )
})
