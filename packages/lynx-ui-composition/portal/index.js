// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

// Capture the host once so a delayed exit always detaches from the same tree.
// The caller owns the element, its styles and the flush that commits the batch.
export function createPortal(element, target = true) {
  const host = target === true ? __GetPageElement() : target
  let mounted = false
  let destroyed = false

  function mount() {
    if (destroyed || mounted) return
    __AppendElement(host, element)
    mounted = true
  }
  function unmount() {
    if (!mounted) return
    __RemoveElement(host, element)
    mounted = false
  }
  return {
    element,
    mount,
    unmount,
    isMounted: () => mounted,
    destroy() {
      destroyed = true
      unmount()
    },
  }
}
