// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { append, flush } from '../shared/elements.js'

// Keep requested visibility separate from attachment during preparation and exit.
export function createPresence(
  parent,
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
  let phase = 'left'
  let mounted = false
  let requested = false
  let revision = 0
  let timer
  let destroyed = false
  function attach(next) {
    if (mounted === next) return
    mounted = next
    if (next) append(parent, element)
    else __RemoveElement(parent, element)
  }
  function paint(next) {
    phase = next
    render?.(phase)
  }
  function update(show, keep = forceMount) {
    if (destroyed) return
    forceMount = keep
    if (show === requested) {
      if (phase === 'left' && mounted !== keep) {
        attach(keep)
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
        if (!show && !forceMount) attach(false)
        flush()
        if (show) onOpen?.()
        else onClose?.()
      }
      if (duration > 0) timer = setTimeout(finish, duration)
      else finish()
    }
    if (show) {
      attach(true)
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
    attach(false)
    phase = 'left'
    flush()
  }
  if (forceMount) update(false)
  return {
    element,
    update,
    isMounted: () => mounted,
    isOpen: () => requested,
    getPhase: () => phase,
    show: () => update(true),
    hide: () => update(false),
    toggle: () => update(!requested),
    destroy,
  }
}
