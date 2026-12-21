// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { detail, flush, listen, styled, text, view } from './elements.js'
import { pan } from './pan.js'

// Keep edge content outside the scrolling viewport. The native scroll view
// still owns all in-range movement, including momentum and list recycling.
export function bounceEdges(
  element,
  { rtl = false, vertical = false, upper, lower, threshold = 0, onBounce },
) {
  const direction = rtl ? -1 : 1
  const fill = 'width:100%;height:100%'
  function slot(content, left) {
    if (!content) return
    if (vertical) {
      return styled(
        view('', content),
        'position:absolute;left:0;width:100%;height:max-content;'
          + (left ? 'bottom' : 'top') + ':100%',
      )
    }
    return styled(
      view('', content),
      'position:absolute;top:0;width:max-content;height:100%;'
        + (left ? 'right' : 'left') + ':100%',
    )
  }
  const track = view('', element, slot(upper, !rtl), slot(lower, rtl))
  const root = styled(view('', track), fill + ';overflow:hidden')
  __SetAttribute(element, 'bounces', false)
  // These hosts keep native horizontal offsets left-to-right even
  // under direction:rtl. Mirror the viewport and restore each card.
  if (rtl) {
    __AddInlineStyle(element, 'direction', 'ltr')
    __AddInlineStyle(element, 'transform', 'scaleX(-1)')
  }
  let width = 0
  let offset = 0
  let extent = Infinity
  let origin
  let shift = 0
  function paint(x, duration = 0) {
    shift = x
    styled(
      track,
      fill + ';overflow:visible;transform:translate' + (vertical ? 'Y' : 'X')
        + '(' + x * direction
        + 'px);transition:transform ' + duration + 'ms ease-out',
    )
    flush()
  }
  paint(0)
  const off = [
    listen(root, 'layoutchange', event => {
      width = vertical ? detail(event).height : detail(event).width
    }),
    listen(element, 'scroll', event => {
      const d = detail(event)
      const scrollLeft = vertical ? d.scrollTop : d.scrollLeft
      const scrollWidth = vertical ? d.scrollHeight : d.scrollWidth
      if (scrollWidth > 0 && width) extent = Math.max(0, scrollWidth - width)
      if (Number.isFinite(scrollLeft)) offset = Math.abs(scrollLeft)
    }),
    listen(element, 'scrolltolower', () => {
      extent = offset
    }),
    pan(root, {
      start() {
        origin = offset
      },
      move({ dx, dy }) {
        if (vertical) [dx, dy] = [dy, dx]
        const distance = direction * dx
        const pull = distance > 0
          ? Math.max(0, distance - origin)
          : Math.min(0, distance + Math.max(0, extent - origin))
        if (
          Math.abs(dx) < Math.abs(dy) || !pull || !(pull > 0 ? upper : lower)
        ) {
          if (shift) paint(0)
          return
        }
        const limit = width || 320
        paint(pull / (1.5 + Math.abs(pull) / limit))
      },
      end() {
        if (!shift) return
        const distance = shift
        paint(0, 300)
        if (Math.abs(distance) >= threshold) {
          onBounce?.(distance > 0 ? 'upper' : 'lower')
        }
      },
      cancel() {
        if (shift) paint(0, 300)
      },
    }),
  ]
  return { element: root, destroy: () => off.forEach(stop => stop()) }
}
export function bounceTag(prefix, upper) {
  const kind = upper ? 'upper' : 'lower'
  const label = word => text(prefix + '__text-line', word)
  return view(
    prefix,
    view(
      prefix + '__surface ' + prefix + '__surface--' + kind,
      label(upper ? 'Start' : 'End'),
      label('Bounce'),
    ),
  )
}
