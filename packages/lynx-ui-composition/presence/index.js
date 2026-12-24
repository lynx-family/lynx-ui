// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { createPortal } from '../portal/index.js'
import { flush } from '../shared/elements.js'

// Keep requested visibility separate from attachment during preparation and exit.
export function createPresence(
  container,
  {
    element,
    prepare,
    render,
    duration = 0,
    forceMount = false,
    onOpen,
    onClose,
  },
) {
  const portal = createPortal(element)
  let phase = 'left'
  let requested = false
  let revision = 0
  let timer
  let destroyed = false
  function setContainer(next) {
    if (destroyed || !next || next === container) return
    container = next
    if (portal.isMounted()) {
      portal.mount(container)
      flush()
    } else update(requested)
  }
  function paint(next) {
    phase = next
    render?.(phase)
  }
  function update(show, keep = forceMount) {
    if (destroyed) return
    forceMount = keep
    // Wait for the first container before starting preparation or callbacks.
    if (!container) {
      requested = show
      return
    }
    if (show === requested && (!show || portal.isMounted())) {
      if (phase === 'left' && portal.isMounted() !== keep) {
        if (keep) portal.mount(container)
        else portal.unmount()
        paint('left')
        flush()
      }
      return
    }
    requested = show
    const token = ++revision
    if (timer !== undefined) clearTimeout(timer)
    function transition() {
      if (token !== revision || (show && phase !== 'measuring')) return
      paint(show ? 'entering' : 'leaving')
      if (token !== revision) return
      flush()
      function finish() {
        if (token !== revision) return
        paint(show ? 'entered' : 'left')
        if (token !== revision) return
        if (!show && !forceMount) portal.unmount()
        flush()
        if (show) onOpen?.()
        else onClose?.()
      }
      if (duration > 0) timer = setTimeout(finish, duration)
      else finish()
    }
    if (show) {
      portal.mount(container)
      paint('measuring')
      if (token !== revision) return
      flush()
      if (prepare) prepare(transition)
      else transition()
    } else transition()
  }
  function destroy() {
    if (destroyed) return
    destroyed = true
    requested = false
    revision++
    if (timer !== undefined) clearTimeout(timer)
    portal.destroy()
    phase = 'left'
    flush()
  }
  if (forceMount) update(false)
  return {
    element,
    update,
    setContainer,
    isMounted: portal.isMounted,
    isOpen: () => requested,
    getPhase: () => phase,
    show: () => update(true),
    hide: () => update(false),
    toggle: () => update(!requested),
    destroy,
  }
}
