// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Form/KeyboardAware/index.css'
import { demoItems } from '../../../../apps/examples/Form/KeyboardAware/data.ts'
import { action } from '../../examples/shared/demo.js'
import { keyboardPage } from '../../input/examples/shared/responder.js'
import { createInput, createTextArea } from '../../input/index.js'
import { append, setText, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createForm } from '../index.js'

example(root => {
  __SetClasses(root, 'demo-container lunaris-dark luna-gradient-berry')
  const page = keyboardPage(root, { className: 'demo-canvas', scrolling: true })
  const initialValues = {}
  for (const item of demoItems) {
    if (item.type !== 'block') initialValues[item.name] = ''
  }
  const formView = view(
    'form-container',
    text('form-title', 'Keyboard-aware Form'),
    text(
      'form-subtitle',
      'Form fields stay visible while typing in a long scroll.',
    ),
    view('form-divider'),
  )
  const result = text('form-values-text', '')
  const bottom = view('bottom-spacer')
  let submitted = false
  const form = createForm({
    initialValues,
    onSubmit(values) {
      setText(result, JSON.stringify(values, null, 2))
      if (!submitted) {
        __RemoveElement(formView, bottom)
        append(formView, view('form-values-display', result), bottom)
        submitted = true
      }
    },
  })
  for (const item of demoItems) {
    if (item.type === 'block') {
      append(formView, view('block'))
      continue
    }
    append(
      formView,
      page.field(events => {
        const options = {
          ...events,
          placeholder: item.placeholder,
          onInput: form.field(item.name),
        }
        const multiline = item.type === 'textarea'
        const field = multiline
          ? createTextArea({
            ...options,
            className: 'form-textarea',
            maxLength: 600,
          })
          : createInput({ ...options, className: 'form-input' })
        return view(
          'form-card',
          text('form-label', item.label),
          view(
            multiline ? 'form-textarea-wrap' : 'input-container',
            page.use(field),
          ),
        )
      }),
    )
  }
  append(
    formView,
    view('form-divider'),
    action('submit-button', 'submit-button-text', 'Submit', form.submit),
    bottom,
  )
  return page.finish(formView)
})
