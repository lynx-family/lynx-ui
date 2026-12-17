// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  css,
  nodes,
  raw,
  sync,
  useControl,
  useLatest,
  useRef,
  useState,
} from '../shared/fixtures/jsx.js'

import { createButton } from './index.js'

export function Button(props) {
  const state = useLatest(props)
  const [active, activate] = useState(false)
  const { children, className, disabled, buttonProps } = props
  const content = nodes(
    typeof children === 'function' ? children({ active, disabled }) : children,
    disabled ? 'disabled' : 'enabled',
  )
  const api = useControl(() => {
    const element = createButton({
      className,
      style: css(props.style),
      disabled,
      onClick: event => {
        const current = state.current
        current.buttonProps?.['main-thread:bindtap']?.(event)
        current.onClick?.(event)
      },
      onActiveChange: typeof children === 'function' ? activate : undefined,
    })
    const control = {
      element,
      content: [],
      destroy() {
        // A disabled-state change replaces the press listeners. Detach the
        // retained label first so it can be mounted by the next button.
        sync(element, control.content, [])
      },
    }
    return control
  }, [disabled])
  if (buttonProps?.id) __SetID(api.element, buttonProps.id)
  sync(api.element, api.content, content)
  api.content = content
  const prev = useRef(className)
  if (prev.current !== className) {
    __SetClasses(
      api.element,
      (className ?? '') + (disabled ? ' ui-disabled' : ''),
    )
    prev.current = className
  }
  return raw(api.element)
}
