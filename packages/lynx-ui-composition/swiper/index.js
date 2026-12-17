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
    blockNativeEvent = false,
    onChange,
  },
) {
  const element = styled(view(''), 'width:100%;overflow:visible')
  attributes(element, {
    'block-native-event': blockNativeEvent,
    flatten: false,
  })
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
  // Use recent movement for release velocity. A fling advances from the
  // dragged position, which may have already traversed one or more cards.
  const samples = []
  let axis
  const stop = pan(element, {
    start() {
      axis = undefined
      samples.length = 0
    },
    move({ dx, dy }) {
      if (!axis && Math.max(Math.abs(dx), Math.abs(dy)) >= 3) {
        axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y'
      }
      if (axis !== 'x') return
      const time = Date.now()
      samples.push({ dx, time })
      while (samples.length > 2 && samples[0].time < time - 50) samples.shift()
      paint(dx)
    },
    end({ dx }) {
      if (axis !== 'x') return
      const first = samples[0]
      const last = samples[samples.length - 1]
      const speed =
        first && first.time < last.time && Date.now() - first.time < 500
          ? 1000 * (last.dx - first.dx) / (last.time - first.time)
          : 0
      const position = index - dx / (itemWidth + spaceBetween)
      if (speed < -300) swipeTo(Math.floor(position + 1.05))
      else if (speed > 300) swipeTo(Math.ceil(position - 1.05))
      else swipeTo(Math.round(position))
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
