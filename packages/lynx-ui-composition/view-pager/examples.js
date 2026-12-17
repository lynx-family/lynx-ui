// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { listen } from '../shared/elements.js'
import {
  fixtureStyle,
  one,
  raw,
  useControl,
  useLatest,
} from '../shared/fixtures/jsx.js'

import { createViewPager } from './index.js'

export function ViewPager(p) {
  const current = useLatest(p)
  const pages = p.data.map((item, i) => one(p.children(item, i), 'page' + i))
  const pager = useControl(
    () => {
      const api = createViewPager({
        ...p,
        initialIndex: p.initialSelectIndex ?? p.initialIndex,
        renderItem: (_, i) => pages[i],
        onPageChange: e => current.current.onPageChange?.(e),
      })
      if (p.id) __SetID(api.element, p.id)
      if (p.style) {
        fixtureStyle(api.element, {
          display: 'flex',
          flexDirection: 'row',
          width: '100%',
          ...p.style,
        })
      }
      // cspell:words offsetchange
      const off = listen(
        api.element,
        'offsetchange',
        e =>
          (current.current['main-thread:onOffsetChange']
            ?? current.current.onOffsetChange)?.(e),
      )
      return {
        ...api,
        destroy() {
          off()
          api.destroy()
        },
      }
    },
    [pages.length],
    p.ref,
  )
  return raw(pager.element)
}
