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
import { clamp, pan } from '../shared/pan.js'

export function createSwiper(
  {
    data,
    renderItem,
    initialIndex = 0,
    itemWidth,
    spaceBetween = 0,
    align = 'center',
    duration = 300,
    onChange,
  },
) {
  const element = styled(view(''), 'width:100%;overflow:visible')
  const row = attributes(view(''), { flatten: false })
  const items = data.map((item, i) => view('', renderItem(item, i)))
  append(element, append(row, ...items))
  let width = 0
  const normalize = i => clamp(i, 0, Math.max(0, items.length - 1))
  let index = normalize(initialIndex)
  function paint(delta = 0, animate = false) {
    const anchor = align === 'center' ? 0.5 : (align === 'end' ? 1 : 0)
    const offset = (width - itemWidth) * anchor
      - index * (itemWidth + spaceBetween) + delta
    styled(
      row,
      'display:flex;flex-direction:row;width:'
        + Math.max(0, items.length * (itemWidth + spaceBetween) - spaceBetween)
        + 'px;flex-shrink:0;overflow:visible;gap:' + spaceBetween
        + 'px;transform:translateX(' + offset + 'px);transition:transform '
        + (animate ? duration : 0) + 'ms ease-out',
    )
    flush()
  }
  function layout() {
    items.forEach(node =>
      styled(node, 'width:' + itemWidth + 'px;flex-shrink:0')
    )
    paint()
  }
  function swipeTo(next) {
    const before = index
    index = normalize(next)
    if (before !== index) onChange?.(index)
    paint(0, true)
  }
  const off = listen(element, 'layoutchange', event => {
    const measured = detail(event).width
    if (width === measured) return
    width = measured
    paint()
  })
  const stop = pan(element, {
    move({ dx }) {
      paint(dx)
    },
    end({ dx }) {
      swipeTo(index - (Math.abs(dx) > itemWidth * 0.2 ? Math.sign(dx) : 0))
    },
    cancel() {
      paint(0, true)
    },
  })
  layout()
  return {
    element,
    swipeTo,
    swipeNext: () => swipeTo(index + 1),
    swipePrev: () => swipeTo(index - 1),
    getIndex: () => index,
    update(options) {
      itemWidth = options.itemWidth ?? itemWidth
      align = options.align ?? align
      layout()
    },
    destroy() {
      stop()
      off()
    },
  }
}
