// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  append,
  attributes,
  listen,
  pageId,
  styled,
} from '../shared/elements.js'
import { clamp } from '../shared/pan.js'

export function createViewPager(
  {
    data,
    className,
    itemClassName,
    initialIndex = 0,
    renderItem,
    enableScroll = true,
    onPageChange,
  },
) {
  const element = styled(
    __CreateElement('viewpager', pageId()),
    'width:100%;display:flex;flex-direction:row',
  )
  const normalize = index =>
    clamp(
      Number.isFinite(index) ? Math.trunc(index) : 0,
      0,
      Math.max(0, data.length - 1),
    )
  if (className) __SetClasses(element, className)
  attributes(element, {
    'initial-select-index': normalize(initialIndex),
    'align-width': true,
    'enable-scroll': enableScroll,
    'allow-horizontal-gesture': enableScroll,
  })
  data.forEach((item, i) => {
    const page = styled(
      __CreateElement('viewpager-item', pageId()),
      'display:flex;width:100%;flex-shrink:0',
    )
    if (itemClassName) __SetClasses(page, itemClassName)
    append(element, append(page, renderItem(item, i)))
  })
  let destroyed = false
  const stop = listen(element, 'change', event => onPageChange?.(event))
  return {
    element,
    destroy() {
      destroyed = true
      stop()
    },
    scrollToPage(index, smooth = true) {
      if (!destroyed && data.length > 0 && Number.isFinite(index)) {
        __InvokeUIMethod(element, 'selectTab', {
          index: normalize(index),
          smooth,
        }, () => {})
      }
    },
  }
}
