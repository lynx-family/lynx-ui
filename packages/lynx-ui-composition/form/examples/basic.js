// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Form/Basic/index.css'
import { formPageData } from '../../../../apps/examples/Form/Basic/data.ts'
import { createButton } from '../../button/index.js'
import { createCheckbox } from '../../checkbox/index.js'
import { createInput } from '../../input/index.js'
import { createRadioGroup } from '../../radio-group/index.js'
import { createScrollView } from '../../scroll-view/index.js'
import { append, setText, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createForm } from '../index.js'

example(root => {
  __AddClass(root, 'luna-gradient-berry')
  const display = text('form-values-display', '{}')
  const status = text('form-submitted-hint', '')
  const initialValues = {
    workspaceType: 'personal',
    workspaceName: 'My Workspace',
    description: 'A place for collaboration',
  }
  const form = createForm({
    initialValues,
    onChanged(values) {
      setText(display, JSON.stringify(values, null, 2))
      setText(status, '')
    },
    onSubmit: () => setText(status, 'Submitted ✓'),
  })
  const type = createRadioGroup({
    className: 'radio-group-container',
    defaultValue: initialValues.workspaceType,
    onValueChange: form.field('workspaceType'),
    items: formPageData.workspaceTypeOptions.map(item => ({
      ...item,
      className: 'radio-item',
      indicatorClass: 'radio-indicator',
      mark: view('radio-indicator-checked-item'),
      content: text('form-label', item.label),
    })),
  })
  function field(name) {
    return view(
      'input-container',
      createInput({
        className: 'form-input',
        style: 'width:100%',
        defaultValue: initialValues[name],
        onInput: form.field(name),
      }).element,
    )
  }
  const agreement = createCheckbox({
    className: 'checkbox-item',
    indicatorClass: 'checkbox-indicator',
    mark: view('checkbox-indicator-checked-item'),
    content: text('form-label', 'I agree to the terms and conditions'),
    onChange: form.field('agreement'),
  })
  const body = view(
    'form-container',
    text('form-title', formPageData.title),
    text('form-subtitle', formPageData.subtitle),
    view('form-divider'),
    text('form-section-title', 'Workspace type'),
    type.element,
    view('form-divider'),
    text('form-section-title', 'Workspace name'),
    field('workspaceName'),
    text('form-section-title', 'Description'),
    field('description'),
    view('form-divider'),
    agreement.element,
    createButton({
      className: 'submit-button',
      content: text('submit-button-text', 'Submit'),
      onClick: form.submit,
    }),
    view('form-divider'),
    status,
    display,
  )
  append(
    root,
    createScrollView({ className: 'demo-canvas', content: body }).element,
  )
})
