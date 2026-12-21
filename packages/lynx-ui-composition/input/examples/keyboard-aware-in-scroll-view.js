// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Input/KeyboardAwareInScrollView/index.css'
import { text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createInput, createTextArea } from '../index.js'
import { keyboardPage } from './shared/responder.js'

example(root => {
  __SetClasses(root, 'container lunaris-dark luna-gradient-rose')
  const page = keyboardPage(root, { className: 'canvas', scrolling: true })
  const items = []
  for (let i = 0; i < 7; i++) {
    const multiline = i === 5
    items.push(
      view('block'),
      page.field(events => {
        const editor = multiline
          ? createTextArea({
            ...events,
            className: 'textarea',
            placeholder: 'Write something...',
            maxLength: 600,
          })
          : createInput({
            ...events,
            className: 'input',
            placeholder: 'Type here',
          })
        const node = page.use(editor)
        return view(
          'card',
          text('label', multiline ? 'TextArea' : 'Input'),
          multiline ? view('textarea-wrap', node) : node,
        )
      }),
    )
  }
  return page.finish(...items)
})
