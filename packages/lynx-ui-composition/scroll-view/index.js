// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { attachBounce, bounceOptions } from '../shared/bounce.js'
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
    bounceableOptions,
    bounces,
    enableRTL = false,
    onScroll,
    onScrollToUpper,
    upperThreshold,
    onScrollToLower,
    lowerThreshold,
    enableScroll = true,
    enabled = enableScroll,
    enableNewArch = supportsNewScroller(),
  } = {},
) {
  const horizontal = scrollOrientation === 'horizontal'
  const element = __CreateScrollView(pageId())
  const bounce = bounceOptions(bounceableOptions)
  const native = bounceableOptions === undefined
    ? bounces ?? true
    : !!bounce && (enableNewArch || bounce.singleSidedBounce === 'iOSBounces')
  if (className) __SetClasses(element, className)
  styled(element, style)
  if (enableRTL) __AddInlineStyle(element, 'direction', 'rtl')
  attributes(element, {
    'scroll-orientation': scrollOrientation,
    'enable-scroll': enabled,
    'scroll-x': horizontal,
    'scroll-y': !horizontal,
    // Align the native scroller with lynx-ui. Demos using a raw scroll-view
    // opt out to preserve native scrollBy and gesture handling.
    'scroll-view-new-arch': enableNewArch || undefined,
    'enable-new-nested': enableNewArch || undefined,
    bounces: native,
    'upper-threshold': upperThreshold,
    'lower-threshold': lowerThreshold,
  })
  append(element, ...[].concat(content))
  let destroyed = false
  const stop = []
  const edges = bounce
      && (!native || bounce.upperBounceItem || bounce.lowerBounceItem
        || bounce.onScrollToBounces)
    ? attachBounce(element, bounce, {
      horizontal,
      rtl: enableRTL,
      native,
      style,
      enabled,
    })
    : undefined
  if (onScrollToUpper) {
    stop.push(
      listen(element, 'scrolltoupper', event => onScrollToUpper(detail(event))),
    )
  }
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
    element: edges?.element ?? element,
    scrollElement: element,
    autoScroll(rate, start, autoStop = true) {
      if (!destroyed) {
        __InvokeUIMethod(
          element,
          'autoScroll',
          { rate, start, autoStop },
          () => {},
        )
      }
    },
    scrollBy(offset) {
      if (!destroyed) {
        __InvokeUIMethod(element, 'scrollBy', { offset }, () => {})
      }
    },
    setEnabled(next) {
      if (destroyed) return
      __SetAttribute(element, 'enable-scroll', next)
      edges?.setEnabled(next)
      flush()
    },
    scrollTo,
    destroy() {
      destroyed = true
      edges?.destroy()
      stop.forEach(off => off())
    },
  }
}
