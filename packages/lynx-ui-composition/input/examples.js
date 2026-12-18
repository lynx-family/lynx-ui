// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { createKeyboardResponder } from './keyboard.js'
import {
  css,
  jsx,
  provide,
  raw,
  useControl,
  useLatest,
  useMemo,
  useRef,
  useState,
} from '../shared/fixtures/jsx.js'

import { createInput } from './index.js'

const root = {}
export const keyboardTrigger = {}
export function KeyboardAwareRoot(p) {
  const controller = useControl(() => createKeyboardResponder(p))
  return provide(root, controller, p.children)
}
export function KeyboardAwareResponder(p) {
  const controller = root.current
  const scrolling = p.as === 'ScrollView'
  const { width = '100%', height = '100%', ...rest } = p.style ?? {}
  const style = css({ width, height, ...(!scrolling && rest) })
  controller.view.style = style
  return jsx(
    'view',
    {
      ref: controller.view,
      className: scrolling ? undefined : p.className,
      flatten: false,
      style,
    },
    scrolling
      ? jsx(
        'scroll-view',
        {
          ref: controller.scroll,
          id: p.scrollviewId ?? 'scrollview',
          className: p.className,
          style: { width: '100%', height: '100%', ...rest },
          'scroll-orientation': 'vertical',
          'scroll-y': true,
        },
        jsx(
          'view',
          {
            ref: controller.content,
            flatten: false,
            style: {
              width: '100%',
              display: 'linear',
              linearOrientation: 'vertical',
            },
          },
          p.children,
          jsx('view', { ref: controller.spacer }),
        ),
      )
      : p.children,
  )
}
export function KeyboardAwareTrigger({ offset = 0, children, ...rest }) {
  const controller = root.current
  const field = useRef()
  field.offset = offset
  const trigger = useMemo(() => ({
    focus: () => controller.focus(field),
    blur: () => controller.blur(field),
  }), [controller])
  return provide(
    keyboardTrigger,
    trigger,
    jsx('view', {
      ...rest,
      ref: field,
      flatten: false,
      'ignore-focus': true,
      bindlayoutchange: event => {
        const height = event.detail.height
        if (field.height === height) return
        field.height = height
        controller.resize(field)
      },
    }, children),
  )
}
export function Input(p) {
  const state = useLatest(p)
  const [, markEdit] = useState(0)
  const trigger = keyboardTrigger.current
  const api = useControl(
    () =>
      createInput({
        ...p,
        style: css(p.style),
        onInput: v => {
          // Reconcile against the parent's value on the next render,
          // even when it declines the edit and schedules no update.
          if (state.current.value !== undefined) {
            api.setValue(v)
            markEdit(n => n + 1)
          }
          state.current.onInput?.(v)
        },
        onFocus: value => {
          state.current.onFocus?.(value)
          trigger?.focus()
        },
        onBlur: value => {
          state.current.onBlur?.(value)
          trigger?.blur()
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
