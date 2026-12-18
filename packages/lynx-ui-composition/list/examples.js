// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { css, one, raw, useControl, values } from '../shared/fixtures/jsx.js'

import { createList } from './index.js'

export function listOptions(p) {
  const data = values(p.children).map((item, i) => {
    const node = typeof item.type === 'function' ? item.type(item.props) : item
    return {
      id: node.props['item-key'] ?? String(i),
      content: one(node.props.children, 'cell' + i),
    }
  })
  return {
    ...p,
    style: css(p.style),
    data,
    getKey: item => item.id,
    renderItem: item => item.content,
  }
}
export function List(p) {
  const options = listOptions(p)
  if (p.listMaxSize) {
    options.style = (options.style ?? '') + ';height:' + p.listMaxSize + 'px'
  }
  const gesture = p['main-thread:gesture']?.current
  if (gesture) {
    // Android can throttle away the final scroll sample. The edge
    // event still reports the exact point at which the sheet can pull.
    options.upperThreshold = 1
    options.onScrollToUpper = () => {
      gesture.offset = 0
    }
    options.onScroll = detail => {
      gesture.offset = detail.scrollTop ?? 0
    }
  }
  const list = useControl(() => createList(options), [], p.ref)
  if (gesture) gesture.element = list.element
  if (p.listId) __SetID(list.element, p.listId)

  return raw(list.element)
}
