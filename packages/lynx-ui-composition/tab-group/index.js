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

export function createTabGroup(
  {
    data,
    className,
    itemClass,
    indicator,
    renderItem,
    initialIndex = 0,
    onTabChanged,
    onClickItem,
  },
) {
  let selected = data[initialIndex] === undefined ? 0 : initialIndex
  const bar = styled(
    view(''),
    'display:flex;flex-direction:row;width:max-content;height:100%',
  )
  const scroll = createScrollView({
    className,
    scrollOrientation: 'horizontal',
    content: bar,
  })
  const off = []
  const rects = []
  function position() {
    const rect = rects[selected]
    if (!rect || !indicator) return
    styled(
      indicator,
      'position:absolute;left:0;bottom:0;width:' + rect.width
        + 'px;transform:translateX(' + rect.left
        + 'px);transition:transform 180ms ease-out,width 180ms ease-out',
    )
  }
  const items = data.map((value, i) => {
    const item = attributes(view(itemClass, renderItem(value, i)), {
      'accessibility-traits': 'button',
    })
    off.push(
      listen(item, 'tap', () => {
        onClickItem?.(i)
        select(i)
      }),
      listen(item, 'layoutchange', event => {
        rects[i] = detail(event)
        if (selected === i) {
          position()
          flush()
        }
      }),
    )
    variants(item, itemClass, { selected: i === selected })
    append(bar, item)
    return item
  })
  if (indicator) {
    attributes(indicator, { 'user-interaction-enabled': false })
    append(bar, styled(indicator, 'position:absolute;left:0;bottom:0;width:0'))
  }
  function select(i) {
    if (!items[i] || selected === i) return
    variants(items[selected], itemClass, { selected: false })
    selected = i
    variants(items[i], itemClass, { selected: true })
    position()
    if (rects[i]) scroll.scrollTo(Math.max(0, rects[i].left - 48))
    onTabChanged?.(i)
    flush()
  }
  return {
    element: scroll.element,
    select,
    getIndex: () => selected,
    destroy() {
      scroll.destroy()
      off.forEach(stop => stop())
    },
  }
}
