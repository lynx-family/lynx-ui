// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

// cspell:words scrollchild headeroffset headerreleased refreshstatechange
import {
  append,
  attributes,
  detail,
  listen,
  pageId,
  styled,
} from '../shared/elements.js'
import { one, raw, useControl, useLatest } from '../shared/fixtures/jsx.js'

import { createScrollCoordinator } from './index.js'

export function ScrollCoordinator(p) {
  const toolbar = one(p.toolbar, 'toolbar')
  const headers = one(p.headers, 'headers')
  const slot = one(p.slot, 'slot')
  const refresh = one(p.refreshOptions?.headerContent, 'refresh')
  const state = useLatest(p)
  const wrapped = !!p.refreshOptions
  const section = useControl(
    () => {
      const api = createScrollCoordinator({
        ...p,
        toolbar,
        headers,
        slot,
        onOffsetChange: v => state.current.onOffsetChange?.(v),
      })
      const fold = api.element
      if (p.id) __SetID(fold, p.id)
      const opts = () => state.current.refreshOptions
      const off = []
      const element = wrapped
        ? styled(
          __CreateElement('x-refresh-view', pageId()),
          'width:100%;height:100%;display:flex;flex-direction:column',
        )
        : fold
      if (wrapped) {
        attributes(element, {
          'enable-loadmore': false,
          'detect-scrollchild': true,
        })
        if (p.className) __SetClasses(element, p.className)
        const header = styled(
          __CreateElement('x-refresh-header', pageId()),
          'width:100%;height:max-content;position:absolute;overflow:visible',
        )
        append(element, append(header, refresh), fold)
        let headerSize = 0, offset = 0
        off.push(
          listen(header, 'layoutchange', e => {
            headerSize = detail(e).height
          }),
          listen(element, 'startrefresh', e => {
            if (opts().enableRefresh) {
              opts().onStartRefresh?.({
                triggeredBy: detail(e).isManual ? 'drag' : 'startRefresh',
              })
            }
          }),
          listen(element, 'headeroffset', e => {
            offset = detail(e).offsetPercent * headerSize
            opts().onRefreshOffsetChange?.({
              offset,
              headerSize,
              isDragging: detail(e).isDragging,
            })
          }),
          listen(
            element,
            'headerreleased',
            () => opts().onHeaderReleased?.({ offset, headerSize }),
          ),
          listen(
            element,
            'refreshstatechange',
            e => opts().onRefreshStateChange?.({ state: detail(e).state }),
          ),
        )
      }
      function invoke(name) {
        if (wrapped) {
          __InvokeUIMethod(element, name, {}, () => {})
        }
      }
      return {
        ...api,
        fold,
        element,
        scrollIntoView(id, smooth) {
          const target = __QuerySelector(__GetPageElement(), '#' + id, {})
          if (target) api.scrollIntoView(target, smooth)
        },
        startRefresh: () => {
          if (opts()?.enableRefresh) invoke('autoStartRefresh')
        },
        finishRefresh: () => invoke('finishRefresh'),
        destroy() {
          off.forEach(stop => stop())
          api.destroy()
        },
      }
    },
    [wrapped],
    p.ref,
  )
  const enabled = !!p.refreshOptions?.enableRefresh
  if (wrapped) __SetAttribute(section.element, 'enable-refresh', enabled)
  attributes(section.fold, {
    'enable-scroll': p.enableScroll ?? true,
    'refresh-mode': enabled ? 'fold' : (p.refreshInSlot ? 'page' : 'none'),
    bounces: enabled || !!p.bounces,
  })
  return raw(section.element)
}
