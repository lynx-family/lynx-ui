// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { flush } from '../shared/elements.js'

// Bind a field's callback to a name. The page owns the actual input nodes.
export function createForm({ initialValues = {}, onChanged, onSubmit } = {}) {
  let values = { ...initialValues }
  const getValues = () => ({ ...values })
  function field(name) {
    return next => {
      if (next === values[name]) return
      values = { ...values, [name]: next }
      onChanged?.(getValues())
      flush()
    }
  }
  function submit() {
    onSubmit?.(getValues())
    flush()
  }
  return { field, submit, getValues }
}
