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
    RTL,
    rtl = RTL ?? false,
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
  let height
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
  let direction = rtl ? -1 : 1
  // Either place the gap on the flex track or include it in each card's
  // translation. Never combine both when switching direction in place.
  function usesCardTransforms() {
    return !!(loop || rtl || customAnimation || mode === 'custom')
  }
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
  let paintedOffset = 0
  let transitionEnd = 0
  let rowStyle
  function paint(dx = 0, animate = false) {
    const { delta, shift = 0 } = edge(dx)
    const distance = itemWidth + spaceBetween
    paintedOffset = index * distance - delta * direction
    transitionEnd = animate ? Date.now() + duration : 0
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
    const start = (width - itemWidth) * (rtl ? 1 - anchor : anchor)
    const alignment = trackStyle?.alignItems
      ? ';align-items:' + trackStyle.alignItems
      : ''
    if (usesCardTransforms()) {
      // Keep the row in flow to measure variable heights. Each card paints
      // independently so a wrap can move a distant card without crossing the viewport.
      const nextStyle =
        'display:flex;flex-direction:row;direction:ltr;overflow:visible;flex-shrink:0'
        + alignment + height
      if (nextStyle !== rowStyle) {
        styled(row, nextStyle)
        rowStyle = nextStyle
      }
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
    rowStyle = undefined
    const offset = start - paintedOffset
    styled(
      row,
      'display:flex;flex-direction:row;direction:ltr;width:'
        + Math.max(0, items.length * distance - spaceBetween)
        + 'px;flex-shrink:0;overflow:visible;gap:' + spaceBetween
        + 'px;transform:translateX(' + offset + 'px);transition:transform '
        + (animate ? duration : 0) + 'ms ease-out' + alignment + height,
    )
    flush()
  }
  function layout(resize = true) {
    height = itemHeight > 0 ? ';height:' + itemHeight + 'px' : ''
    if (!usesCardTransforms() && resize) {
      items.forEach(node =>
        styled(node, 'width:' + itemWidth + 'px;flex-shrink:0' + height)
      )
    }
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
  function swipeTo(next, { animate = true } = {}) {
    if (destroyed || !Number.isFinite(next)) return
    axis = 'interrupted'
    const before = index
    index = normalize(Math.trunc(next))
    // A drag can land exactly on a different page, including across the
    // loop boundary. Commit the index without starting another transition.
    const distance = itemWidth + spaceBetween
    const period = items.length * distance
    let remaining = index * distance - paintedOffset
    if (loop && period) remaining -= Math.round(remaining / period) * period
    if (Math.abs(remaining) >= 1e-10) paint(0, animate)
    else if (transitionEnd > Date.now()) paint()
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
    swipeNext: options => swipeTo(index + 1, options),
    swipePrev: options => swipeTo(index - 1, options),
    getIndex: () => index,
    update(options) {
      if (destroyed) return
      autoPlay = options.autoPlay ?? autoPlay
      autoPlayInterval = options.autoPlayInterval ?? autoPlayInterval
      schedule()
      const nextRTL = options.rtl ?? options.RTL ?? rtl
      const nextWidth = options.itemWidth ?? itemWidth
      const nextHeight = options.itemHeight ?? itemHeight
      const nextMode = options.mode ?? mode
      const nextAlign = options.align ?? align
      const nextGap = options.spaceBetween ?? spaceBetween
      const resize = nextWidth !== itemWidth || nextHeight !== itemHeight
      if (
        !resize && nextRTL === rtl && nextMode === mode && nextAlign === align
      ) {
        if (nextGap === spaceBetween) return
        // Custom layouts own card placement. A new step only changes the
        // mapping from drag distance to progress on the next gesture.
        if (mode === 'custom' && !touching) {
          spaceBetween = nextGap
          paintedOffset = index * (itemWidth + spaceBetween)
          return
        }
      }
      axis = 'interrupted'
      const resetCards = resize || usesCardTransforms()
      rtl = nextRTL
      direction = rtl ? -1 : 1
      itemWidth = nextWidth
      itemHeight = nextHeight
      mode = nextMode
      align = nextAlign
      spaceBetween = nextGap
      layout(resetCards)
    },
    destroy() {
      destroyed = true
      clearPlay()
      stop()
      off()
    },
  }
}
