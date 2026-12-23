// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { createButton } from '../../button/index.js'
import { append, attributes, pageId, text } from '../../shared/elements.js'

// Helpers for example pages. Ownership stays with the page that creates a node.
export function action(className, labelClass, label, onClick) {
  return createButton({ className, content: text(labelClass, label), onClick })
}
export function replaceChildren(parent, ...children) {
  for (const child of [...__GetChildren(parent)]) __RemoveElement(parent, child)
  return append(parent, ...children)
}
export function disposeTogether(...controllers) {
  return {
    destroy() {
      for (const controller of controllers) {
        if (typeof controller === 'function') controller()
        else controller?.destroy?.()
      }
    },
  }
}
export function picture(className, src) {
  const node = __CreateImage(pageId())
  if (className) __SetClasses(node, className)
  return attributes(node, { src })
}
export function screenSize() {
  const { pixelWidth, pixelHeight, pixelRatio } = LynxRuntime.getSystemInfo()
  return { width: pixelWidth / pixelRatio, height: pixelHeight / pixelRatio }
}
