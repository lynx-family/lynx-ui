// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { attributes, flush, listen } from './elements.js'

export function listenTrigger(element, open) {
  return listen(element, 'tap', () => {
    if (__GetAttributeByName(element, 'user-interaction-enabled') !== false) {
      open()
    }
  })
}

export function press(
  element,
  { disabled, role = 'button', label, onClick },
  paint,
) {
  attributes(element, {
    accessible: true,
    'user-interaction-enabled': disabled ? false : undefined,
    'accessibility-traits': role,
    'accessibility-label': label,
    'event-through': false,
  })
  let active = false
  function set(next) {
    if (active === next || disabled) return
    active = next
    paint(active)
    flush()
  }
  paint(false)
  if (disabled) return () => {}
  const stop = [
    listen(element, 'touchstart', () => set(true)),
    listen(element, 'touchcancel', () => set(false)),
    listen(element, 'touchend', () => set(false)),
    listen(element, 'tap', event => onClick?.(event)),
  ]
  return () => stop.forEach(off => off())
}
