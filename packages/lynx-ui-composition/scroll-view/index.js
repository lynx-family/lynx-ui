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

function supportsNewScroller() {
  const version = LynxRuntime.getSystemInfo()?.lynxSdkVersion
  if (!version) return true
  const [major, minor] = version.split('.')
  return Number(major) > 4 || (Number(major) === 4 && Number(minor) >= 3)
}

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
    enableNewArch = supportsNewScroller(),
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
    // Align the native scroller with lynx-ui. Demos using a raw scroll-view
    // opt out to preserve native scrollBy and gesture handling.
    'scroll-view-new-arch': enableNewArch || undefined,
    'enable-new-nested': enableNewArch || undefined,
    bounces: enableNewArch ? false : undefined,
    'lower-threshold': lowerThreshold,
  })
  setEnabled(enabled)
  append(element, ...[].concat(content))
  let destroyed = false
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
    if (destroyed) return
    __InvokeUIMethod(element, 'scrollTo', {
      index: 0,
      offset,
      smooth,
    }, () => {})
  }
  return {
    element,
    setEnabled(next) {
      if (destroyed) return
      setEnabled(next)
      flush()
    },
    scrollTo,
    destroy() {
      destroyed = true
      stop.forEach(off => off())
    },
  }
}
