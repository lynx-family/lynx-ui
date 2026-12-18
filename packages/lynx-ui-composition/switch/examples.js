// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  css,
  raw,
  useControl,
  useLatest,
  values,
} from '../shared/fixtures/jsx.js'

import { createSwitch } from './index.js'

export const SwitchTrack = 'view'
export const SwitchThumb = 'view'
function resolve(node) {
  while (typeof node.type === 'function') node = node.type(node.props)
  return node.props
}
export function Switch(p) {
  const [track, thumb] = values(p.children).map(child => resolve(child))
  const current = useLatest(p)
  const api = useControl(
    () =>
      createSwitch({
        ...p,
        hitSlop: p.switchProps,
        trackClass: track.className,
        thumbClass: thumb.className,
        trackStyle: css(track.style),
        onChange: v => current.current.onChange?.(v),
      }),
    [p.disabled],
  )
  if (p.checked !== undefined) api.setChecked(p.checked, false)
  return raw(api.element)
}
