// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/FeedList/Basic/index.css'
import '../../../../apps/examples/FeedList/shared/FeedCard/index.css'
import '../../../../apps/examples/FeedList/shared/RefreshHeader/index.css'
import {
  FEED_INITIAL,
  FEED_MORE,
  FEED_REFRESH,
} from '../../../../apps/examples/FeedList/Basic/data.ts'
import {
  append,
  attributes,
  pageId,
  styled,
  text,
  view,
} from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createFeedList } from '../index.js'

function spinner(className) {
  const node = __CreateImage(pageId())
  __SetClasses(node, className)
  return attributes(node, {
    src:
      'https://lf-lynx.tiktok-cdns.com/obj/lynx-artifacts-oss-sg/plugin/static/loading.gif',
  })
}

example(root => {
  let refreshed = false
  let timer
  const header = { key: 'header' }
  const feed = createFeedList({
    className: 'feed-list',
    data: [header, ...FEED_INITIAL],
    getKey: item => item.key,
    refreshHeader: view('refresh-header', spinner('refresh-header__spinner')),
    loadingFooter: view(
      'load-more-footer',
      spinner('load-more-footer__spinner'),
    ),
    endFooter: text('no-more-data-footer', 'That\'s everything!'),
    onRefresh(done) {
      refreshed = !refreshed
      if (timer !== undefined) clearTimeout(timer)
      timer = setTimeout(
        () => done([header, ...(refreshed ? FEED_REFRESH : FEED_INITIAL)]),
        2000,
      )
    },
    onLoadMore(done) {
      timer = setTimeout(() => done(FEED_MORE, false), 2000)
    },
    renderItem(item) {
      if (item === header) return view('demo-header')
      return styled(
        view(
          '',
          styled(
            view(
              'feed-card',
              text('feed-card__letter', item.letter),
              text('feed-card__title', 'FeedList'),
              text('feed-card__subtitle', '@lynx-js/lynx-ui'),
            ),
            'height:500px',
          ),
        ),
        'width:100%;height:max-content;display:flex;flex-direction:column',
      )
    },
  })
  append(root, feed.element)
  return {
    destroy() {
      if (timer !== undefined) clearTimeout(timer)
      feed.destroy()
    },
  }
})
