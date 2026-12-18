// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { createList } from '../list/index.js'
import {
  append,
  attributes,
  detail,
  listen,
  pageId,
  styled,
} from '../shared/elements.js'

export function createFeedList(options) {
  const { onRefresh, onLoadMore, refreshHeader, loadingFooter, endFooter } =
    options
  const element = styled(
    __CreateElement('refresh', pageId()),
    'display:flex;flex-direction:column;width:100%;height:100%',
  )
  attributes(element, {
    'enable-refresh': !!onRefresh,
    'enable-loadmore': false,
  })
  const header = styled(
    __CreateElement('refresh-header', pageId()),
    'position:absolute;width:100%;height:max-content;overflow:visible',
  )
  append(element, append(header, refreshHeader))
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
      if (refresh) __InvokeUIMethod(element, 'finishRefresh', {}, () => {})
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
    bounces: options.bounces ?? !!onRefresh,
    data: rows(),
    onScrollToLower: () => load(false),
    getKey: (item, i) =>
      item === loading || item === end
        ? 'footer'
        : 'item:' + (options.getKey?.(item, i) ?? String(i)),
    renderItem(item, i) {
      if (item === loading) return loadingFooter
      if (item === end) return endFooter
      return options.renderItem(item, i)
    },
  })
  append(element, list.element)
  const stop = listen(
    element,
    'startrefresh',
    e => load(true, detail(e)?.isManual ? 'drag' : 'startRefresh'),
  )
  return {
    element,
    refresh: () => load(true),
    loadMore: () => load(false),
    scrollTo: list.scrollTo,
    destroy() {
      destroyed = true
      revision++
      stop()
      list.destroy()
    },
  }
}
