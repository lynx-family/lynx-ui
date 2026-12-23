// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  append,
  attributes,
  detail,
  flush,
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
    onPageWillChange,
    onOffsetChange,
    pageHeights,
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
  function resize(offset) {
    if (!pageHeights || !Number.isFinite(offset)) return
    const i = Math.floor(offset)
    const from = pageHeights[i]
    if (!Number.isFinite(from)) return
    const height = from + (offset - i) * ((pageHeights[i + 1] ?? from) - from)
    __AddInlineStyle(element, 'height', height + 'px')
  }
  resize(normalize(initialIndex))
  // cspell:words offsetchange willchange
  const stopOffset = pageHeights || onOffsetChange
    ? listen(element, 'offsetchange', event => {
      if (pageHeights) {
        // iOS reports the offset as a decimal string.
        resize(Number(detail(event).offset))
        flush()
      }
      onOffsetChange?.(event)
    })
    : undefined
  let destroyed = false
  const stop = onPageChange && listen(element, 'change', onPageChange)
  const stopWillChange = onPageWillChange
    && listen(element, 'willchange', onPageWillChange)
  return {
    element,
    destroy() {
      destroyed = true
      stopOffset?.()
      stop?.()
      stopWillChange?.()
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
