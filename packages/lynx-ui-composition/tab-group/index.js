// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { createScrollView } from '../scroll-view/index.js'
import {
  append,
  attributes,
  detail,
  flush,
  listen,
  styled,
  variants,
  view,
} from '../shared/elements.js'
import { motion, spring } from '../shared/motion.js'

export function createTabGroup(
  {
    data,
    className,
    itemClass,
    tabsItemWrapperClass,
    indicator,
    renderItem,
    initialIndex = 0,
    instant = false,
    indicatorAnimation,
    onTabChanged,
    onClickItem,
  },
) {
  let selected = data[initialIndex] === undefined ? 0 : initialIndex
  const bar = styled(
    view(tabsItemWrapperClass),
    'display:flex;flex-direction:row;height:100%;'
      + (tabsItemWrapperClass ? '' : 'width:max-content'),
  )
  const scroll = createScrollView({
    className,
    scrollOrientation: 'horizontal',
    content: bar,
  })
  const off = []
  const widths = []
  let destroyed = false
  let slide
  let layoutFrame
  let pendingCenter = selected > 0
  function position(animate) {
    if (!indicator) return
    let x = 0
    for (let i = 0; i <= selected; i++) {
      if (!widths[i]) return
      if (i < selected) x += widths[i]
    }
    const target = [x, widths[selected]]
    if (!slide) {
      slide = motion(target, ([left, width]) => {
        styled(
          indicator,
          'position:absolute;bottom:0;left:0;width:' + width
            + 'px;transform:translateX(' + left + 'px)',
        )
      })
      animate = false
    }
    slide.set(
      target,
      animate ? 420 : 0,
      t => spring(t * 0.42, indicatorAnimation),
    )
  }
  const items = data.map((value, i) => {
    const item = attributes(view(itemClass, renderItem(value, i)), {
      flatten: false,
      'accessibility-traits': 'button',
    })
    off.push(
      listen(item, 'tap', () => {
        onClickItem?.(i)
        select(i)
      }),
      listen(item, 'layoutchange', event => {
        const width = detail(event).width
        if (widths[i] === width) return
        widths[i] = width
        if (i > selected || layoutFrame !== undefined) return
        // iOS can deliver the first measurements inside the initial layout
        // commit. Paint once it has finished, before the first selection.
        layoutFrame = requestAnimationFrame(() => {
          layoutFrame = undefined
          position(false)
          if (pendingCenter && widths[selected]) {
            pendingCenter = false
            center(selected, false)
          }
          flush()
        })
      }),
    )
    variants(item, itemClass, { selected: i === selected })
    append(bar, item)
    return item
  })
  // One indicator in content coordinates moves with the scrolling strip.
  if (indicator && items[selected]) {
    attributes(indicator, { flatten: false, 'user-interaction-enabled': false })
    append(
      bar,
      styled(indicator, 'position:absolute;bottom:0;left:0;width:0px'),
    )
  }
  function center(i, smooth) {
    __InvokeUIMethod(items[i], 'scrollIntoView', {
      scrollIntoViewOptions: {
        block: 'center',
        inline: 'center',
        behavior: smooth ? 'smooth' : 'instant',
      },
    }, () => {})
  }
  function select(i, smooth = !instant) {
    if (destroyed || !items[i]) return
    // A scroll requested before attachment has no native target yet.
    pendingCenter = i > 0 && !widths[i]
    center(i, smooth)
    if (selected === i) return
    variants(items[selected], itemClass, { selected: false })
    if (layoutFrame !== undefined) {
      cancelAnimationFrame(layoutFrame)
      layoutFrame = undefined
      position(false)
    }
    selected = i
    position(smooth)
    variants(items[i], itemClass, { selected: true })
    onTabChanged?.(i)
    flush()
  }
  return {
    element: scroll.element,
    select,
    getIndex: () => selected,
    destroy() {
      destroyed = true
      if (layoutFrame !== undefined) cancelAnimationFrame(layoutFrame)
      slide?.stop()
      scroll.destroy()
      off.forEach(stop => stop())
    },
  }
}
