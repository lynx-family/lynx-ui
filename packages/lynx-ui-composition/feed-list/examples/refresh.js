// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/FeedList/shared/FeedCard/index.css'
import '../../../../apps/examples/FeedList/shared/RefreshHeader/index.css'
import '../../../../apps/examples/FeedList/shared/base.css'
import '../../../../apps/examples/FeedList/Refresh/index.css'
import {
  FEED_INITIAL,
  FEED_REFRESH,
} from '../../../../apps/examples/FeedList/Refresh/data.ts'
import { action, disposeTogether, picture } from '../../examples/shared/demo.js'
import { append, styled, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createFeedList } from '../index.js'

example(root => {
  __SetClasses(root, 'lunaris-dark demo-container')
  const rows = data => [{ key: 'demo-header' }, ...data, { key: 'demo-footer' }]
  let refreshed = false
  let timer
  const feed = createFeedList({
    className: 'feed-list',
    data: rows(FEED_INITIAL),
    getKey: item => item.key,
    refreshHeader: view(
      'refresh-header',
      picture(
        'refresh-header__spinner',
        'https://lf-lynx.tiktok-cdns.com/obj/lynx-artifacts-oss-sg/plugin/static/loading.gif',
      ),
      text('refresh-header__text', 'Refreshing'),
    ),
    renderItem({ key, letter }) {
      if (!letter) return view(key)
      return styled(
        view(
          '',
          styled(
            view(
              'feed-card',
              text('feed-card__letter', letter),
              text('feed-card__title', 'FeedList'),
              text('feed-card__subtitle', '@lynx-js/lynx-ui'),
            ),
            'height:500px',
          ),
        ),
        'width:100%;height:max-content',
      )
    },
    onRefresh(done) {
      if (timer != null) clearTimeout(timer)
      timer = setTimeout(() => {
        timer = undefined
        refreshed = !refreshed
        done(rows(refreshed ? FEED_REFRESH : FEED_INITIAL))
      }, 1500)
    },
  })
  append(
    root,
    feed.element,
    view(
      'demo-actions',
      action('action-button', 'action-button__text', 'Refresh', () => {
        if (timer == null) {
          __InvokeUIMethod(feed.element, 'autoStartRefresh', {}, () => {})
        }
      }),
    ),
  )
  return disposeTogether(feed, () => {
    if (timer != null) clearTimeout(timer)
  })
})
