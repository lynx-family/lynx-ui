// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { detail, flush, listen, styled, view } from './elements.js'
import { pan } from './pan.js'

export function bounceOptions(value) {
  if (value === true) return {}
  if (!value?.enableBounces || value.singleSidedBounce === 'none') return
  return value
}

// Native scroll views move their own content. Translate only the edge slots.
// Legacy scrollers and recycled lists report clamped offsets, so move a
// single track by the part of the drag that native scrolling did not consume.
export function attachBounce(
  scroll,
  options,
  {
    horizontal,
    rtl,
    native,
    isRefreshEnabled,
    style,
    enabled = true,
    content = scroll,
  },
) {
  const side = options.singleSidedBounce
  const upper = side !== 'lower'
  const lower = side !== 'upper'
  const reverse = horizontal && rtl
  const direction = reverse ? -1 : 1
  const axis = horizontal ? 'X' : 'Y'
  const size = horizontal ? 'width' : 'height'
  const position = horizontal ? 'scrollLeft' : 'scrollTop'
  const length = horizontal ? 'scrollWidth' : 'scrollHeight'
  const fill = 'width:100%;height:100%'
  function slot(content, start) {
    if (!content) return
    const edge = horizontal
      ? (start === !!reverse ? 'left' : 'right')
      : (start ? 'bottom' : 'top')
    return styled(
      view('', content),
      'position:absolute;' + edge + ':100%;'
        + (horizontal
          ? 'top:0;width:max-content;height:100%'
          : 'left:0;width:100%;height:max-content'),
    )
  }
  const first = upper ? slot(options.upperBounceItem, true) : undefined
  const last = lower ? slot(options.lowerBounceItem, false) : undefined
  const track = native
    ? content
    : styled(view('', content, first, last), fill + ';overflow:visible')
  let element = content
  if (!native || first || last) {
    const bounds = style?.split(';').filter(rule =>
      /^\s*(?:width|height|border[-\w]*radius)\s*:/.test(rule)
    ).join(';')
    element = styled(
      native ? view('', track, first, last) : view('', track),
      fill + ';overflow:hidden;' + (bounds ?? ''),
    )
  }
  let viewport = (horizontal ? options.estimatedWidth : options.estimatedHeight)
    ?? 0
  let extent = Infinity
  let contentSize
  let offset = 0
  let shift = 0
  let peak = 0
  let edge
  function remember(distance) {
    if (!distance) return
    const next = distance > 0 ? 'upper' : 'lower'
    peak = Math.max(next === edge ? peak : 0, Math.abs(distance))
    edge = next
  }
  function finish(cancelled) {
    const threshold = edge === 'upper'
      ? options.startBounceTriggerDistance
      : options.endBounceTriggerDistance
    const notify = !cancelled && edge && peak > (threshold ?? 0)
    const direction = edge
    edge = undefined
    peak = 0
    if (notify) options.onScrollToBounces?.({ direction })
  }
  function translate(node, amount) {
    if (node) {
      __AddInlineStyle(
        node,
        'transform',
        'translate' + axis + '(' + amount * direction + 'px)',
      )
    }
  }
  function paint(distance) {
    if (shift === distance) return
    shift = distance
    if (native) {
      if (!first && !last) return
      translate(first, Math.max(distance, 0))
      translate(last, Math.min(distance, 0))
    } else {
      translate(track, distance)
    }
    flush()
  }
  function updateExtent() {
    if (viewport && Number.isFinite(contentSize)) {
      extent = Math.max(0, contentSize - viewport)
    }
  }
  const off = [
    listen(scroll, 'layoutchange', event => {
      viewport = event.params?.[size] ?? detail(event)[size] ?? viewport
      updateExtent()
    }),
    listen(scroll, 'scroll', event => {
      if (!enabled) return
      const data = detail(event)
      if (Number.isFinite(data[length])) {
        contentSize = data[length]
        updateExtent()
      }
      const value = data[position]
      if (!Number.isFinite(value)) return
      offset = Math.max(0, value)
      if (!native) return
      const distance = value < 0 && upper && !isRefreshEnabled?.()
        ? -value
        : (lower ? Math.min(0, extent - value) : 0)
      remember(distance)
      paint(distance)
    }),
  ]
  let frame
  function stop() {
    if (frame !== undefined) cancelAnimationFrame(frame)
    frame = undefined
  }
  if (native) {
    off.push(listen(scroll, 'scrollend', () => {
      paint(0)
      finish(false)
    }))
  } else {
    // Same rubber-band coefficient and critical damping as useRefreshAndBounce.
    let origin, carry
    function release(cancelled) {
      if (!shift) return
      const initial = shift
      const start = Date.now()
      function settle() {
        const t = 15 * (Date.now() - start) / 1000
        const next = initial * (1 + t) * Math.exp(-t)
        frame = undefined
        if (Math.abs(next) < .5) paint(0)
        else {
          paint(next)
          frame = requestAnimationFrame(settle)
        }
      }
      frame = requestAnimationFrame(settle)
      remember(initial)
      finish(cancelled)
    }
    // List scroll events are throttled and the content size is estimated
    // while cells are recycled. Pagination can also fire before the end.
    // Only an edge event carries the terminal offset for this layout.
    if (__GetTag(scroll) === 'list') {
      // cspell:words scrolltoupperedge scrolltoloweredge
      off.push(
        listen(scroll, 'scrolltoupperedge', () => {
          offset = 0
        }),
        listen(scroll, 'scrolltoloweredge', event => {
          const end = detail(event)[position]
          if (!Number.isFinite(end)) return
          offset = extent = Math.max(0, end)
          contentSize = extent + viewport
        }),
      )
    } else {
      off.push(listen(scroll, 'scrolltolower', () => {
        if (!Number.isFinite(contentSize)) extent = offset
      }))
    }
    off.push(
      pan(element, {
        start() {
          stop()
          origin = enabled ? offset : undefined
          // Invert the resistance curve when an in-flight return is grabbed.
          const size = viewport || 320
          carry = shift * size / (.55 * Math.max(1, size - Math.abs(shift)))
        },
        move({ dx, dy }) {
          if (origin == null || !enabled) return
          const distance = carry + direction * (horizontal ? dx : dy)
          const cross = horizontal ? dy : dx
          let pull = 0
          if (
            Math.abs(distance) >= Math.abs(cross)
            && (options.alwaysBouncing !== false || extent > 0)
          ) {
            if (upper && distance > 0 && !isRefreshEnabled?.()) {
              pull = Math.max(0, distance - origin)
            }
            if (lower && distance < 0) {
              pull = Math.min(0, distance + Math.max(0, extent - origin))
            }
          }
          const scaled = .55 * pull
          paint(scaled / (1 + Math.abs(scaled) / (viewport || 320)))
        },
        end: () => release(false),
        cancel: () => release(true),
      }),
    )
  }
  return {
    element,
    setEnabled(next) {
      enabled = next
      if (!enabled) {
        stop()
        paint(0)
        finish(true)
      }
    },
    destroy() {
      stop()
      for (const remove of off) remove()
    },
  }
}
