// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { listOptions } from '../list/examples.js'
import { createList } from '../list/index.js'
import { useBounce } from '../shared/fixtures/bounce.js'
import { one, useControl, useLatest, useRef } from '../shared/fixtures/jsx.js'

import { createFeedList } from './index.js'

export function FeedList(p) {
  const options = listOptions(p)
  const header = one(p.refreshOptions?.headerContent, 'header')
  const state = useLatest({ p, options })
  const request = useRef()
  const feed = useControl(
    () => {
      if (!p.refreshOptions) {
        if (p.enableRTL && p.bounceableOptions?.enableBounces) {
          for (const item of options.data) {
            __AddInlineStyle(item.content, 'transform', 'scaleX(-1)')
          }
        }
        const list = createList({
          ...options,
          bounces: p.bounceableOptions?.enableBounces,
        })
        if (p.listId) __SetID(list.element, p.listId)
        return list
      }
      const ctl = createFeedList({
        ...options,
        refreshHeader: header,
        onRefresh: p.refreshOptions?.enableRefresh
          ? (done, triggeredBy) => {
            request.current = done
            state.current.p.refreshOptions.onStartRefresh?.({ triggeredBy })
          }
          : undefined,
      })
      return {
        ...ctl,
        startRefresh: () =>
          __InvokeUIMethod(ctl.element, 'autoStartRefresh', {}, () => {}),
        finishRefresh() {
          // Let the updated rows reach the list before completing native refresh.
          requestAnimationFrame(() => {
            request.current?.(state.current.options.data)
            request.current = undefined
          })
        },
      }
    },
    [],
    p.ref,
  )
  return useBounce(feed.element, p)
}
