// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { detail, flush, listen, styled, view } from '../elements.js'
import { pan } from '../pan.js'
import { one, raw, useControl, useLatest } from './jsx.js'

// Keep edge content outside the scrolling viewport. The native scroll view
// still owns all in-range movement, including momentum and list recycling.
export function useBounce(element, props) {
  const options = props.bounceableOptions
  const upper = one(options?.upperBounceItem, 'upper')
  const lower = one(options?.lowerBounceItem, 'lower')
  const state = useLatest(options)
  const control = useControl(() => {
    if (!options?.enableBounces || (!upper && !lower)) return { element }
    const rtl = !!props.enableRTL
    const direction = rtl ? -1 : 1
    const fill = 'width:100%;height:100%'
    function slot(content, left) {
      if (!content) return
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
        fill + ';overflow:visible;transform:translateX(' + x * direction
          + 'px);transition:transform ' + duration + 'ms ease-out',
      )
      flush()
    }
    paint(0)
    const off = [
      listen(root, 'layoutchange', event => {
        width = detail(event).width
      }),
      listen(element, 'scroll', event => {
        const { scrollLeft, scrollWidth } = detail(event)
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
          const {
            startBounceTriggerDistance = 0,
            endBounceTriggerDistance = 0,
            onScrollToBounces,
          } = state.current
          const distance = shift
          paint(0, 300)
          if (
            Math.abs(distance) >= (distance > 0
              ? startBounceTriggerDistance
              : endBounceTriggerDistance)
          ) {
            onScrollToBounces?.({ direction: distance > 0 ? 'upper' : 'lower' })
          }
        },
        cancel() {
          if (shift) paint(0, 300)
        },
      }),
    ]
    return { element: root, destroy: () => off.forEach(stop => stop()) }
  })
  return raw(control.element)
}
