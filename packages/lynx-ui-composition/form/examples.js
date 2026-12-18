// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { Button } from '../button/examples.js'
import { Input } from '../input/examples.js'
import { jsx, provide, useControl } from '../shared/fixtures/jsx.js'

import { createForm } from './index.js'

const form = {}
export function FormRoot(p) {
  const state = useControl(() => createForm(p))
  return provide(form, state, p.children)
}
export function FormField(p) {
  const change = form.current.field(p.name)
  return jsx(Input, { ...p, multiline: p.as === 'TextArea', onInput: change })
}
export function FormSubmitButton(p) {
  const current = form.current
  return jsx(Button, { ...p, onClick: () => p.onSubmit(current.getValues()) })
}
