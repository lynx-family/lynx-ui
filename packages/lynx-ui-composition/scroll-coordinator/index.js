// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  append,
  attributes,
  detail,
  flush,
  listen,
  measure,
  pageId,
  styled,
  variants,
} from '../shared/elements.js'
import { attachRefresh } from '../shared/refresh.js'

export function createScrollCoordinator(
  {
    className,
    toolbar,
    headers,
    slot,
    enableScroll = true,
    refreshOptions,
    refreshInSlot = false,
    bounces = false,
    onOffsetChange,
    onSticky,
    onLeaveSticky,
  },
) {
  const element = __CreateElement('scroll-coordinator', pageId())
  const base = refreshOptions ? '' : className ?? ''
  styled(
    element,
    'width:100%;height:100%;z-index:0;display:flex;flex-direction:column;overflow:visible',
  )
  __SetClasses(element, base)
  attributes(element, { 'enable-scroll': enableScroll, granularity: 0.01 })
  function configureRefresh(enabled) {
    attributes(element, {
      'refresh-mode': enabled ? 'fold' : (refreshInSlot ? 'page' : 'none'),
      bounces: enabled || bounces,
    })
  }
  configureRefresh(refreshOptions?.enableRefresh)
  const refresh = refreshOptions
    ? attachRefresh(element, refreshOptions, configureRefresh)
    : undefined
  if (refresh && className) __SetClasses(refresh.element, className)
  function part(name, child, style) {
    const node = __CreateElement('scroll-coordinator-' + name, pageId())
    styled(node, 'width:100%;overflow:visible;' + style)
    append(element, append(node, child))
    return node
  }
  if (toolbar) part('toolbar', toolbar, 'display:flex;z-index:2')
  const header = part(
    'header',
    headers,
    'position:absolute;height:max-content;z-index:1',
  )
  part('slot', slot, 'display:flex;flex-direction:column;flex:1;z-index:1')
  let sticky = false
  let revision = 0
  let destroyed = false
  const stop = listen(element, 'offset', event => {
    const { offset, height } = detail(event)
    const next = height > 0 && offset / height >= 0.99
    const changed = next !== sticky
    if (changed) {
      sticky = next
      variants(element, base, { sticky })
      if (sticky) onSticky?.()
      else onLeaveSticky?.()
    }
    if (destroyed) return
    onOffsetChange?.({ offset, height, sticky })
    if (changed || onOffsetChange) flush()
  })
  function scrollTo(offset, smooth = true) {
    if (destroyed) return
    revision++
    __InvokeUIMethod(element, 'setFoldExpanded', {
      offset: offset + 'px',
      smooth,
    }, () => {})
  }
  return {
    ...refresh,
    element: refresh?.element ?? element,
    coordinatorElement: element,
    scrollTo,
    scrollToTop: smooth => scrollTo(0, smooth),
    scrollToSticky: smooth => scrollTo(99999999, smooth),
    scrollIntoView(target, smooth) {
      if (destroyed) return
      const token = ++revision
      measure(header, origin => {
        if (revision !== token) return
        measure(target, bounds => {
          if (revision === token) scrollTo(bounds.top - origin.top, smooth)
        })
      })
    },
    setEnabled(next) {
      if (destroyed) return
      __SetAttribute(element, 'enable-scroll', next)
      flush()
    },
    destroy() {
      destroyed = true
      revision++
      stop()
      refresh?.destroy()
    },
  }
}
