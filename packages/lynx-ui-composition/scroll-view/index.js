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

export function createScrollView(
  {
    className,
    style,
    content,
    scrollOrientation = 'vertical',
    onScroll,
    onScrollToLower,
    lowerThreshold,
    enabled = true,
  } = {},
) {
  const horizontal = scrollOrientation === 'horizontal'
  const element = __CreateScrollView(pageId())
  if (className) __SetClasses(element, className)
  styled(element, style)
  function setEnabled(next) {
    attributes(element, {
      'scroll-x': next && horizontal,
      'scroll-y': next && !horizontal,
      'enable-scroll': next,
    })
  }
  attributes(element, {
    'scroll-orientation': scrollOrientation,
    'lower-threshold': lowerThreshold,
  })
  setEnabled(enabled)
  append(element, ...[].concat(content))
  const stop = []
  if (onScroll) {
    stop.push(listen(element, 'scroll', event => onScroll(detail(event))))
  }
  if (onScrollToLower) {
    stop.push(
      listen(element, 'scrolltolower', event => onScrollToLower(detail(event))),
    )
  }
  function scrollTo(offset, smooth = true) {
    __InvokeUIMethod(element, 'scrollTo', {
      index: 0,
      offset: offset + 'px',
      smooth,
    }, () => {})
  }
  return {
    element,
    setEnabled(next) {
      setEnabled(next)
      flush()
    },
    scrollTo,
    destroy: () => stop.forEach(off => off()),
  }
}
