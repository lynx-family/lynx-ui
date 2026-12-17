// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { view } from '../shared/elements.js'
import {
  jsx,
  one,
  part,
  provide,
  raw,
  useControl,
  useEffect,
  useLatest,
  useRef,
} from '../shared/fixtures/jsx.js'

import { createDialog } from './index.js'

export const DialogTrigger = 'dialog-trigger'
export const DialogView = 'dialog-view'
export const DialogContent = 'dialog-content'
const closeScope = {}
export function DialogClose(props) {
  return jsx('view', { ...props, ref: closeScope.current })
}
export const DialogBackdrop = 'dialog-backdrop'
export function DialogRoot(p) {
  const trigger = part(p.children, DialogTrigger)
  const viewport = part(p.children, DialogView)
  const backdrop = part(p.children, DialogBackdrop)
  const body = part(p.children, DialogContent)
  const props = useLatest(p)
  const open = one(trigger && jsx('view', trigger), 'trigger')
  const holder = useControl(() => view(''))
  const target = useRef()
  const content = provide(closeScope, target, jsx('view', body))[0].element
  const api = useControl(() => {
    return createDialog(holder, {
      trigger: open,
      close: target.current,
      content,
      className: viewport?.className,
      contentClass: body?.className,
      backdropClass: backdrop?.className,
      onOpen: () => {
        props.current.onShowChange?.(true)
        props.current.onOpen?.()
      },
      onClose: () => {
        props.current.onShowChange?.(false)
        props.current.onClose?.()
      },
    })
  })
  useEffect(() => api.update(!!p.show), [p.show])
  return [raw(open), raw(holder)]
}
