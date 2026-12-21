// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  append,
  attributes,
  detail,
  flush,
  listen,
  styled,
  view,
} from '../shared/elements.js'

// Move a separate native layer so the border stays with the button on iOS.
// Keep the caller's styles intact and wait for the first native measurement.
export function attachFooter(surface, footer, onHeightChange) {
  const layer = attributes(view('', footer), {
    flatten: false,
    'implicit-animation': false,
    'event-through': false,
  })
  let height
  let visible = 0
  function position(size) {
    visible = size
    const top = height == null ? '100vh' : Math.max(0, size - height) + 'px'
    styled(
      layer,
      'position:absolute;left:0;top:0;width:100%;transition:none;transform:translateY('
        + top + ')',
    )
  }
  position(0)
  append(surface, layer)
  const off = listen(footer, 'layoutchange', event => {
    const next = detail(event).height ?? event.params?.height
    if (!Number.isFinite(next) || height === Math.max(0, next)) return
    height = Math.max(0, next)
    position(visible)
    onHeightChange?.(height)
    flush()
  })
  return {
    position,
    destroy() {
      off()
      __RemoveElement(layer, footer)
      __RemoveElement(surface, layer)
      if (height) onHeightChange?.(0)
    },
  }
}

// Subtract the space already occupied by the surface, handle and header.
// Only pad the part of the body that still intersects the unsafe area.
export function createSheetBody({
  className,
  content,
  viewportInsets = {},
  nested = true,
  horizontal = false,
  enableRTL = false,
}) {
  const axis = horizontal
    ? 'min-width:0;height:100%'
    : 'min-height:0;width:100%'
  const style = 'display:flex;flex-direction:column;overflow:hidden;'
    + (nested ? 'flex:1;' + axis : 'width:100%')
  const body = styled(
    view(className, ...[].concat(content)),
    nested ? 'flex-grow:1;flex-shrink:1;' + axis : '',
  )
  const element = styled(view('', body), style)
  let padding
  let measured
  let bounds
  function apply() {
    const { top, right, bottom, left, extent } = bounds
    const before = nested && measured ? Math.max(0, extent - measured) : 0
    const { start, end } = viewportInsets
    const value = [
      (viewportInsets.top ?? 0) - top - (horizontal ? 0 : before),
      (viewportInsets.right ?? (enableRTL ? start : end) ?? 0) - right
      - (horizontal && enableRTL ? before : 0),
      (viewportInsets.bottom ?? 0) - bottom,
      (viewportInsets.left ?? (enableRTL ? end : start) ?? 0) - left
      - (horizontal && !enableRTL ? before : 0),
    ].map(n => Math.max(0, n) + 'px').join(' ')
    if (padding === value) return false
    padding = value
    styled(element, style + ';padding:' + value)
    return true
  }
  function update(side, visible, extent, viewport, insets = {}) {
    bounds = { top: 0, right: 0, bottom: 0, left: 0, ...insets, extent }
    const opposite =
      { bottom: 'top', top: 'bottom', right: 'left', left: 'right' }[side]
    bounds[opposite] = viewport - visible - bounds[side]
    apply()
  }
  const destroy = listen(element, 'layoutchange', event => {
    measured = detail(event)[horizontal ? 'width' : 'height']
    if (bounds && apply()) flush()
  })
  return { body, element, update, destroy }
}
