// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { attributes } from '../shared/elements.js'
import {
  css,
  nodes,
  raw,
  sync,
  useControl,
  useLatest,
} from '../shared/fixtures/jsx.js'

import { createScrollView } from './index.js'

export function ScrollView(p) {
  const current = useLatest(p)
  const content = nodes(p.children)
  const scroll = useControl(
    () => {
      const control = createScrollView({
        ...p,
        style: css(p.style),
        onScroll: d => {
          const gesture = current.current['main-thread:gesture']
          if (gesture?.current) gesture.current.offset = d.scrollTop ?? 0
          current.current.onScroll?.({ detail: d })
        },
      })
      if (p.scrollviewId) __SetID(control.element, p.scrollviewId)
      attributes(control.element, {
        ...p.scrollViewProps,
        bounces: p.bounces ?? p.bounceableOptions?.enableBounces,
      })
      return { ...control, content: [] }
    },
    [],
    p.ref,
  )
  sync(scroll.element, scroll.content, content)
  scroll.content = content
  return raw(scroll.element)
}
