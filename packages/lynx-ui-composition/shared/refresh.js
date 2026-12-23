// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.
// cspell:words headeroffset headerreleased scrollchild

import {
  append,
  attributes,
  detail,
  flush,
  listen,
  pageId,
  styled,
} from './elements.js'

// The refresh header and the scrollable content must belong to the same
// native refresh element. The owner decides when its data is ready.
export function attachRefresh(content, options, onEnabled) {
  let enabled = !!options.enableRefresh
  let destroyed = false
  let headerSize = 0
  let offset = 0
  const element = styled(
    __CreateElement('refresh', pageId()),
    'display:flex;flex-direction:column;width:100%;height:100%',
  )
  attributes(element, {
    'enable-refresh': enabled,
    'enable-loadmore': false,
    'detect-scrollchild': true,
  })
  const header = styled(
    __CreateElement('refresh-header', pageId()),
    'position:absolute;width:100%;height:max-content;overflow:visible',
  )
  append(element, append(header, options.headerContent), content)
  const off = [
    listen(element, 'startrefresh', e => {
      if (enabled) {
        options.onStartRefresh?.({
          triggeredBy: detail(e).isManual ? 'drag' : 'startRefresh',
        })
      }
    }),
  ]
  if (options.onRefreshOffsetChange || options.onHeaderReleased) {
    off.push(
      listen(header, 'layoutchange', event => {
        headerSize = event.params?.height ?? detail(event).height ?? 0
      }),
      listen(element, 'headeroffset', event => {
        if (!enabled) return
        const { offsetPercent = 0, isDragging } = detail(event)
        offset = offsetPercent * headerSize
        options.onRefreshOffsetChange?.({
          offset,
          headerSize,
          offsetPercent,
          isDragging,
        })
      }),
      listen(element, 'headerreleased', () => {
        if (enabled) options.onHeaderReleased?.({ offset, headerSize })
      }),
    )
  }
  return {
    element,
    startRefresh() {
      if (enabled && !destroyed) {
        __InvokeUIMethod(element, 'autoStartRefresh', {}, () => {})
      }
    },
    finishRefresh() {
      if (!destroyed) __InvokeUIMethod(element, 'finishRefresh', {}, () => {})
    },
    setRefreshEnabled(next) {
      if (destroyed || next === enabled) return
      enabled = next
      __SetAttribute(element, 'enable-refresh', enabled)
      onEnabled?.(enabled)
      flush()
    },
    destroy() {
      destroyed = true
      for (const stop of off) stop()
    },
  }
}
