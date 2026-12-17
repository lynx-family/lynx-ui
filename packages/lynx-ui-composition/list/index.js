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

// Native requests cells on demand. Keep each cell's identity until its data is
// removed, including when the native recycler requests a previously seen index.
export function createList(options) {
  const {
    className,
    style,
    renderItem,
    getKey = (_, i) => String(i),
    scrollOrientation = 'vertical',
    estimatedItemSize,
    onScrollToLower,
    onScroll,
  } = options
  const cells = new Map()
  let data = []
  function cell(list, index) {
    if (cells.has(index)) return cells.get(index)
    const item = __CreateElement('list-item', pageId())
    attributes(item, { 'item-key': getKey(data[index], index) })
    append(item, renderItem(data[index], index))
    append(list, item)
    cells.set(index, item)
    return item
  }
  // These two calls complete native list operations on a specific element.
  // LynxRuntime.flushElementTree only submits page roots.
  function render(list, listID, index, operationID) {
    const item = cell(list, index)
    const elementID = __GetElementUniqueID(item)
    __FlushElementTree(item, {
      triggerLayout: true,
      listID,
      operationID,
      elementID,
    })
    return elementID
  }
  function batch(list, listID, indexes, operationIDs) {
    const elementIDs = indexes.map(index =>
      __GetElementUniqueID(cell(list, index))
    )
    __FlushElementTree(list, {
      triggerLayout: true,
      listID,
      operationIDs,
      elementIDs,
    })
  }
  const element = __CreateList(pageId(), render, () => {}, {}, batch)
  if (className) __SetClasses(element, className)
  styled(element, options.enableRTL ? (style ?? '') + ';direction:rtl' : style)
  attributes(element, {
    'experimental-batch-render-strategy': estimatedItemSize > 0 ? 1 : undefined,
    'custom-list-name': 'list-container',
    'experimental-disable-platform-implementation': true,
    'list-type': 'single',
    'scroll-orientation': scrollOrientation,
    'vertical-orientation': scrollOrientation === 'vertical',
    'column-count': 1,
    'enable-scroll': true,
    'enable-nested-scroll': true,
    'lower-threshold-item-count': 1,
    bounces: options.bounces ?? false,
  })
  function setData(next) {
    // Appending a page leaves the existing cells and scroll position intact.
    let first = 0
    while (
      first < data.length && first < next.length && data[first] === next[first]
    ) first++
    const removeAction = []
    for (let i = first; i < data.length; i++) {
      removeAction.push(i)
      const item = cells.get(i)
      if (item) {
        // Release caller-owned nodes such as a loading footer before reuse.
        for (const child of __GetChildren(item)) __RemoveElement(item, child)
        __RemoveElement(element, item)
        cells.delete(i)
      }
    }
    data = next.slice()
    const insertAction = data.slice(first).map((item, i) => ({
      position: first + i,
      type: 'list-item',
      'item-key': getKey(item, first + i),
      ...(estimatedItemSize > 0
        ? { 'estimated-main-axis-size-px': estimatedItemSize }
        : {}),
    }))
    __SetAttribute(element, 'update-list-info', {
      insertAction,
      removeAction,
      updateAction: [],
    })
  }
  setData(options.data)
  const off = []
  if (onScrollToLower) {
    off.push(listen(element, 'scrolltolower', onScrollToLower))
  }
  if (onScroll) off.push(listen(element, 'scroll', e => onScroll(detail(e))))
  function invoke(method, params, callback) {
    __InvokeUIMethod(element, method, params, res => callback?.(res.data))
  }
  return {
    element,
    update(next) {
      setData(next)
      flush()
    },
    scrollTo(index, alignTo = 'top', smooth = true, offset = 0) {
      invoke('scrollToPosition', {
        index,
        position: index,
        alignTo,
        smooth,
        offset,
        useScroller: true,
      })
    },
    autoScroll(rate, start, autoStop = true) {
      invoke('autoScroll', { rate, start, autoStop })
    },
    getVisibleCells(callback) {
      invoke('getVisibleCells', {}, callback)
    },
    destroy() {
      off.forEach(stop => stop())
      __UpdateListCallbacks(element, null, null, null)
      cells.clear()
    },
  }
}
