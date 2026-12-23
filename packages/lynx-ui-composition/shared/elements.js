// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

export function pageId() {
  return __GetElementUniqueID(__GetPageElement())
}

export function append(parent, ...nodes) {
  for (const node of nodes) if (node != null) __AppendElement(parent, node)
  return parent
}

export function attributes(element, values) {
  for (const [name, value] of Object.entries(values)) {
    if (value != null) __SetAttribute(element, name, value)
  }
  return element
}

export function styled(element, style) {
  if (style) __SetInlineStyles(element, style)
  return element
}

export function view(className, ...children) {
  const node = __CreateView(pageId())
  if (className) __SetClasses(node, className)
  return append(node, ...children)
}

export function text(className, value) {
  const node = __CreateText(pageId())
  if (className) __SetClasses(node, className)
  return append(node, __CreateRawText(String(value)))
}

export function setText(node, value) {
  __SetAttribute(__GetChildren(node)[0], 'text', String(value))
}

export function variants(element, base, states) {
  const classes = [base]
  for (const [name, active] of Object.entries(states)) {
    if (active) classes.push('ui-' + name)
  }
  __SetClasses(element, classes.filter(Boolean).join(' '))
}

export function flush() {
  if (!LynxRuntime.isDestroyed()) LynxRuntime.flushElementTree()
}

export function listen(node, type, handler, options = {}) {
  __AddEventListener(node, type, handler, options)
  return () => __RemoveEventListener(node, type, handler, options)
}

export function detail(event) {
  return event.detail ?? event.params ?? {}
}

export function measure(node, callback, onError) {
  __InvokeUIMethod(node, 'boundingClientRect', {
    relativeTo: '',
    androidEnableTransformProps: true,
  }, result => {
    if (result?.code === 0 && result.data) callback(result.data)
    else onError?.()
  })
}
