// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { createScrollView } from '../scroll-view/index.js'
import {
  append,
  attributes,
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
    )
    styled(item, 'position:relative')
    variants(item, itemClass, { selected: i === selected })
    append(bar, item)
    return item
  })
  // Keep the indicator in the selected tab's coordinate space while the bar scrolls.
  if (indicator && items[selected]) {
    attributes(indicator, { flatten: false, 'user-interaction-enabled': false })
    append(
      items[selected],
      styled(indicator, 'position:absolute;bottom:0;left:0;width:100%'),
    )
  }
  function select(i) {
    if (!items[i]) return
    __InvokeUIMethod(items[i], 'scrollIntoView', {
      scrollIntoViewOptions: {
        block: 'center',
        inline: 'center',
        behavior: 'smooth',
      },
    }, () => {})
    if (selected === i) return
    variants(items[selected], itemClass, { selected: false })
    if (indicator) {
      __RemoveElement(items[selected], indicator)
      append(items[i], indicator)
    }
    selected = i
    variants(items[i], itemClass, { selected: true })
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
