// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  css,
  jsx,
  provide,
  raw,
  useControl,
  useLatest,
} from '../shared/fixtures/jsx.js'

import { createInput } from './index.js'

const responder = {}
export function KeyboardAwareRoot(p) {
  return p.children
}
export function KeyboardAwareResponder(p) {
  if (p.as === 'ScrollView') {
    return jsx('scroll-view', {
      ...p,
      'scroll-orientation': 'vertical',
      'scroll-y': true,
    })
  }
  return p.className || p.style ? jsx('view', p) : p.children
}
export function KeyboardAwareTrigger(p) {
  return provide(responder, p, p.children)
}
export function Input(p) {
  const state = useLatest(p)
  const trigger = responder.current
  const api = useControl(
    () =>
      createInput({
        ...p,
        style: css(p.style),
        onInput: v => state.current.onInput?.(v),
        onFocus: value => {
          state.current.onFocus?.(value)
          if (trigger) {
            __InvokeUIMethod(api.element, 'scrollIntoView', {
              scrollIntoViewOptions: { block: 'center', behavior: 'smooth' },
            }, () => {})
          }
        },
      }),
    [p.disabled],
    p.ref,
  )
  if (p.value !== undefined) api.setValue(p.value)
  return raw(api.element)
}
export function TextArea(p) {
  return Input({ ...p, multiline: true })
}
