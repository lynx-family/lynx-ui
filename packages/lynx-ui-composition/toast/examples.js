// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { view } from '../shared/elements.js'
import {
  jsx,
  one,
  raw,
  useControl,
  useEffect,
  useLatest,
  useState,
} from '../shared/fixtures/jsx.js'

import { createToast } from './index.js'

export const ToastContent = 'toast-content'
export const ToastDraggableContent = 'toast-draggable'
export const ToastPositioner = 'toast-positioner'
export function ToastRoot(p) {
  const position = p.children.props
  const card = position.children
  const body = card.props
  const content = one(
    jsx(
      'view',
      { className: body.className, style: body.style },
      body.children,
    ),
  )
  const current = useLatest(p)
  const holder = useControl(() => view(''))
  const api = useControl(() =>
    createToast(holder, {
      content,
      className: position.className,
      duration: body.duration
        ?? (body.useDefaultAnimation === false ? 300 : 200),
      forceMount: p.forceMount ?? position.forceMount,
      useDefaultAnimation: body.useDefaultAnimation,
      swipeDirection: body.swipeDirection,
      draggable: card.type === ToastDraggableContent,
      autoCloseDelay: p.autoCloseDelay ?? 0,
      onOpen: () => current.current.onOpen?.(),
      onClose: () => current.current.onClose?.(),
    })
  )
  useEffect(() => {
    if (p.show) api.show()
    else api.hide()
  }, [p.show])
  return raw(holder)
}
export const toast = {}
export function ToastMountPoint() {
  const [config, set] = useState()
  toast.open = set
  toast.close = () => set(undefined)
  if (!config) return null
  return jsx(ToastRoot, {
    ...config.root,
    show: true,
    autoCloseDelay: config.duration,
    onClose: () => {
      config.root.onClose?.()
      set(undefined)
    },
  })
}
