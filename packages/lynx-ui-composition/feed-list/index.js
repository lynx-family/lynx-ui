// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { createList } from '../list/index.js'
import { attachBounce, bounceOptions } from '../shared/bounce.js'
import { view } from '../shared/elements.js'
import { attachRefresh } from '../shared/refresh.js'

export function createFeedList(options) {
  const {
    onRefresh,
    onLoadMore,
    refreshHeader,
    loadingFooter,
    endFooter,
    refreshOptions,
  } = options
  let refreshEnabled = refreshOptions?.enableRefresh ?? !!onRefresh
  const horizontal = options.scrollOrientation === 'horizontal'
  const bounce = bounceOptions(options.bounceableOptions)
  const native = bounce?.singleSidedBounce === 'iOSBounces'
  const rtl = horizontal && options.enableRTL
  let items = options.data
  let destroyed = false
  let pending = false
  let more = true
  let revision = 0
  const loading = {}, end = {}
  function rows() {
    if (pending && loadingFooter) return [...items, loading]
    if (!more && endFooter) return [...items, end]
    return items
  }
  function load(refresh, triggeredBy) {
    if (destroyed) return
    if (refresh && !onRefresh) return
    if (!refresh && (pending || !more || !onLoadMore)) return
    const token = ++revision
    pending = true
    if (!refresh) list.update(rows())
    const request = refresh ? onRefresh : onLoadMore
    function finish(next, hasMore = true) {
      if (revision !== token) return
      revision++
      pending = false
      if (next != null) {
        more = hasMore
        items = refresh ? next : items.concat(next)
      }
      list.update(rows())
      if (refresh) refreshControl.finishRefresh()
    }
    try {
      request(finish, triggeredBy)
    } catch (error) {
      finish()
      throw error
    }
  }
  const list = createList({
    ...options,
    // On iOS the native refresh header is driven by the list's top overscroll.
    bounces: options.bounces ?? (refreshEnabled || native),
    // A fling can replace the estimated extent before the next throttled
    // event. Use current offsets only for the opt-in bounce gesture.
    scrollEventThrottle: options.scrollEventThrottle
      ?? (bounce && !native ? 0 : undefined),
    enableRTL: !rtl && options.enableRTL,
    data: rows(),
    onScrollToLower(event) {
      options.onScrollToLower?.(event)
      load(false)
    },
    getKey: (item, i) =>
      item === loading || item === end
        ? 'footer'
        : 'item:' + (options.getKey?.(item, i) ?? String(i)),
    renderItem(item, i) {
      const child = item === loading
        ? loadingFooter
        : (item === end ? endFooter : options.renderItem(item, i))
      if (!rtl) return child
      const cell = view('', child)
      __AddInlineStyle(cell, 'transform', 'scaleX(-1)')
      return cell
    },
  })
  // Native lists have no row to reverse. Mirror the viewport and each
  // recycled cell, leaving the content's own transforms intact.
  if (rtl) {
    __AddInlineStyle(list.element, 'direction', 'ltr')
    __AddInlineStyle(list.element, 'transform', 'scaleX(-1)')
  }
  if (options.listId) __SetID(list.element, options.listId)
  // Do not put an inactive vertical refresh recognizer between a horizontal
  // list and its bounce gesture.
  const refreshControl = horizontal && bounce && !refreshOptions && !onRefresh
    ? undefined
    : attachRefresh(list.element, {
      headerContent: refreshHeader,
      ...refreshOptions,
      enableRefresh: refreshEnabled,
      onStartRefresh(info) {
        if (onRefresh) load(true, info.triggeredBy)
        else refreshOptions?.onStartRefresh?.(info)
      },
    }, enabled => {
      refreshEnabled = enabled
      __SetAttribute(
        list.element,
        'bounces',
        options.bounces ?? (enabled || native),
      )
    })
  const edges = bounce && attachBounce(list.element, bounce, {
    horizontal,
    rtl,
    native,
    isRefreshEnabled: () => refreshEnabled,
    style: options.style,
    content: refreshControl?.element,
  })
  return {
    ...refreshControl,
    element: edges?.element ?? refreshControl?.element ?? list.element,
    scrollElement: list.element,
    refresh: () => onRefresh ? load(true) : refreshControl?.startRefresh(),
    loadMore: () => load(false),
    scrollTo: list.scrollTo,
    destroy() {
      destroyed = true
      revision++
      edges?.destroy()
      refreshControl?.destroy()
      list.destroy()
    },
  }
}
