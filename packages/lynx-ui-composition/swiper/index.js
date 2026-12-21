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
    itemHeight,
    spaceBetween = 0,
    align = 'center',
    duration = 300,
    rtl = false,
    loop = false,
    autoPlay = false,
    autoPlayInterval = 2000,
    customAnimation,
    customAnimationFirstScreen,
    mode = 'normal',
    trackStyle,
    blockNativeEvent = false,
    bounceConfig,
    onChange,
  },
) {
  const element = styled(view(''), 'width:100%;overflow:visible')
  attributes(element, {
    'block-native-event': blockNativeEvent,
    flatten: false,
  })
  // Percentage-height placeholders need a definite track before they can
  // measure visibility. Leave variable-height tracks sized by their children.
  const height = itemHeight > 0 ? ';height:' + itemHeight + 'px' : ''
  const row = attributes(view(''), { flatten: false })
  const items = data.map((item, i) => {
    const card = view('', renderItem(item, i))
    if (customAnimation) attributes(card, { flatten: false })
    return card
  })
  // For stacked cards paint the initial back-to-front order even on hosts
  // that composite transformed siblings in insertion order.
  const slots = []
  if (customAnimationFirstScreen) {
    const stack = items.map((node, i) => ({
      node,
      index: i,
      order: customAnimationFirstScreen(i - initialIndex, i)?.zIndex ?? i,
    }))
    stack.sort((a, b) => a.order - b.order)
    stack.forEach(({ index }, slot) => {
      slots[index] = slot
    })
    append(element, append(row, ...stack.map(entry => entry.node)))
  } else append(element, append(row, ...items))
  const bounce = !loop && bounceConfig?.enable ? bounceConfig : undefined
  const startSlot = bounce?.startBounceItem && view('', bounce.startBounceItem)
  const endSlot = bounce?.endBounceItem && view('', bounce.endBounceItem)
  append(element, startSlot, endSlot)
  let width = 0
  const direction = rtl ? -1 : 1
  const normalize = i =>
    loop && items.length > 0
      ? ((i % items.length) + items.length) % items.length
      : clamp(i, 0, Math.max(0, items.length - 1))
  let index = normalize(
    Number.isFinite(initialIndex) ? Math.trunc(initialIndex) : 0,
  )
  function edge(dx) {
    if (loop) return { delta: dx }
    const distance = itemWidth + spaceBetween
    const raw = direction * dx - index * distance
    const excess = raw
      - clamp(raw, -Math.max(0, items.length - 1) * distance, 0)
    if (!excess) return { delta: dx }
    const start = excess > 0
    const size = bounce
      ? (start ? bounce.startBounceItemWidth : bounce.endBounceItemWidth) ?? 50
      : 0
    // Match ReactLynx's resistance curve. Two slot widths of pull reveal
    // the full slot and a disabled edge stops at the last card.
    const pull = Math.min(Math.abs(excess), 2 * size)
    const offset = size > 0 ? 1.5 * pull / (1 + pull / size) : 0
    const shift = (start ? 1 : -1) * offset
    return { delta: dx + direction * (shift - excess), shift, offset, start }
  }
  function paintSlot(node, size, left, offset, animate) {
    if (!node) return
    styled(
      node,
      'position:absolute;top:0;height:100%;width:' + size + 'px;'
        + (left ? 'right' : 'left') + ':100%;transform:translateX(' + offset
        + 'px);transition:transform ' + (animate ? duration : 0)
        + 'ms ease-out',
    )
  }
  const lastPositions = []
  function paint(dx = 0, animate = false) {
    const { delta, shift = 0 } = edge(dx)
    if (bounce) {
      paintSlot(
        startSlot,
        bounce.startBounceItemWidth ?? 50,
        !rtl,
        direction * Math.max(shift, 0),
        animate,
      )
      paintSlot(
        endSlot,
        bounce.endBounceItemWidth ?? 50,
        rtl,
        direction * Math.min(shift, 0),
        animate,
      )
    }
    const anchor = align === 'center' ? 0.5 : (align === 'end' ? 1 : 0)
    const distance = itemWidth + spaceBetween
    const start = (width - itemWidth) * (rtl ? 1 - anchor : anchor)
    const alignment = trackStyle?.alignItems
      ? ';align-items:' + trackStyle.alignItems
      : ''
    if (loop || rtl || customAnimation) {
      // Keep the row in flow to measure variable heights. Each card paints
      // independently so a wrap can move a distant card without crossing the viewport.
      styled(
        row,
        'display:flex;flex-direction:row;direction:ltr;overflow:visible;flex-shrink:0'
          + alignment + height,
      )
      items.forEach((node, i) => {
        let progress = i - index + delta * direction / distance
        if (loop) progress -= Math.round(progress / items.length) * items.length
        const style = customAnimation?.(progress, i)
        const x = (mode === 'custom'
          ? (rtl ? width - itemWidth : 0)
          : start + progress * direction * distance)
          - (slots[i] ?? i) * itemWidth
        const jump = loop
          && Math.abs(lastPositions[i] - progress) > items.length / 2
        lastPositions[i] = progress
        const ms = animate && !jump ? duration : 0
        styled(
          node,
          'width:' + itemWidth + 'px' + height
            + ';position:relative;flex-shrink:0;overflow:visible;z-index:'
            + (style?.zIndex ?? style?.['z-index'] ?? (items.length - i))
            + ';transform:translateX(' + x + 'px) ' + (style?.transform ?? '')
            + ';opacity:' + (style?.opacity ?? 1)
            + ';transition:transform ' + ms + 'ms ease-out,opacity ' + ms
            + 'ms ease-out',
        )
      })
      flush()
      return
    }
    const offset = (width - itemWidth) * anchor
      - index * (itemWidth + spaceBetween) + delta
    styled(
      row,
      'display:flex;flex-direction:row;width:'
        + Math.max(0, items.length * (itemWidth + spaceBetween) - spaceBetween)
        + 'px;flex-shrink:0;overflow:visible;gap:' + spaceBetween
        + 'px;transform:translateX(' + offset + 'px);transition:transform '
        + (animate ? duration : 0) + 'ms ease-out' + alignment + height,
    )
    flush()
  }
  function layout() {
    items.forEach(node =>
      styled(node, 'width:' + itemWidth + 'px;flex-shrink:0' + height)
    )
    paint()
  }
  let destroyed = false
  let axis
  let timer
  let touching = false
  let paused = false
  function clearPlay() {
    if (timer != null) clearTimeout(timer)
    timer = undefined
  }
  function schedule() {
    clearPlay()
    if (!autoPlay || destroyed || paused || touching || items.length < 2) return
    if (!loop && index === items.length - 1) return
    timer = setTimeout(() => {
      timer = undefined
      swipeTo(index + 1)
    }, autoPlayInterval + duration)
  }
  function swipeTo(next) {
    if (destroyed || !Number.isFinite(next)) return
    axis = 'interrupted'
    const before = index
    index = normalize(Math.trunc(next))
    paint(0, true)
    schedule()
    if (before !== index) onChange?.(index)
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
  const stop = pan(element, {
    start() {
      touching = true
      clearPlay()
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
      touching = false
      if (axis !== 'x') return schedule()
      const { offset, start } = edge(dx)
      if (offset) {
        const notify = start
          ? bounce.onStartBounceItemBounce
          : bounce.onEndBounceItemBounce
        notify?.({ type: start ? 'start' : 'end', offset })
      }
      if (destroyed || axis !== 'x') return
      const first = samples[0]
      const last = samples[samples.length - 1]
      const speed =
        first && first.time < last.time && Date.now() - first.time < 500
          ? direction * 1000 * (last.dx - first.dx) / (last.time - first.time)
          : 0
      const position = index - direction * dx / (itemWidth + spaceBetween)
      if (speed < -300) swipeTo(Math.floor(position + 1.05))
      else if (speed > 300) swipeTo(Math.ceil(position - 1.05))
      else swipeTo(Math.round(position))
    },
    cancel() {
      touching = false
      schedule()
      if (axis === 'x') paint(0, true)
    },
  })
  layout()
  schedule()
  return {
    element,
    swipeTo,
    pause() {
      paused = true
      clearPlay()
    },
    start() {
      paused = false
      schedule()
    },
    swipeNext: () => swipeTo(index + 1),
    swipePrev: () => swipeTo(index - 1),
    getIndex: () => index,
    update(options) {
      if (destroyed) return
      axis = 'interrupted'
      itemWidth = options.itemWidth ?? itemWidth
      align = options.align ?? align
      autoPlay = options.autoPlay ?? autoPlay
      autoPlayInterval = options.autoPlayInterval ?? autoPlayInterval
      schedule()
      layout()
    },
    destroy() {
      destroyed = true
      clearPlay()
      stop()
      off()
    },
  }
}
