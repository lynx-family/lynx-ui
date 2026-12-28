// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

// A native node can be returned through different JS handles.
function sameContainer(parent, container) {
  return !!parent
    && __GetElementUniqueID(parent) === __GetElementUniqueID(container)
}

// The caller chooses the container and batches the tree change with its styles.
export function createPortal(element, container) {
  let current
  let destroyed = false

  function mount(next) {
    if (destroyed || !next) return
    const parent = __GetParent(element)
    if (!sameContainer(parent, next)) {
      if (parent) __RemoveElement(parent, element)
      __AppendElement(next, element)
    }
    current = next
  }
  function isMounted() {
    return !!current && sameContainer(__GetParent(element), current)
  }
  function unmount() {
    if (isMounted()) __RemoveElement(current, element)
    current = undefined
  }
  if (container) mount(container)
  return {
    element,
    mount,
    unmount,
    isMounted,
    destroy() {
      destroyed = true
      unmount()
    },
  }
}
