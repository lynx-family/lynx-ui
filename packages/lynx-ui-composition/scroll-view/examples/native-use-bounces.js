// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/ScrollView/NativeUseBounces/index.css'
import { bounceEdges } from '../../shared/bounce.js'
import { disposeTogether } from '../../shared/demo.js'
import { append, flush, setText, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createScrollView } from '../index.js'

example(root => {
  const labels = [
    'scrollTop',
    'min scrollTop',
    'max upper',
    'max lower',
    'scrollHeight',
  ]
  const stats = labels.map(label => text('metric', label + ': 0.0'))
  const event = text('metric metric--event', 'bounce event: none (0)')
  let count = 0
  let upper = 0
  let lower = 0
  const cards = Array.from(
    { length: 12 },
    (_, i) =>
      view(
        'card',
        text('card__index', i + 1),
        view(
          'card__copy',
          text('card__title', 'Native ScrollView'),
          text('card__subtitle', 'scroll-view-new-arch=true'),
        ),
      ),
  )
  const scroll = createScrollView({
    className: 'scroll-view',
    style: 'width:100%;height:420px;border-radius:20px',
    content: view('scroll-content', ...cards),
    onScroll({ scrollTop = 0, scrollHeight = 0 }) {
      upper = Math.max(upper, -scrollTop)
      lower = Math.max(lower, scrollTop - scrollHeight)
      const values = [scrollTop, -upper, upper, lower, scrollHeight]
      stats.forEach((node, i) =>
        setText(node, labels[i] + ': ' + values[i].toFixed(1))
      )
      flush()
    },
  })
  __SetAttribute(scroll.element, 'scroll-view-new-arch', true)
  const item = kind =>
    view(
      'bounce-item bounce-item--' + kind,
      text('bounce-item__label', 'Native ' + kind + ' bounce'),
      text('bounce-item__hint', 'Threshold: 48px'),
    )
  const edges = bounceEdges(scroll.element, {
    vertical: true,
    threshold: 48,
    upper: item('upper'),
    lower: item('lower'),
    onBounce(kind) {
      setText(event, 'bounce event: ' + kind + ' (' + (++count) + ')')
      flush()
    },
  })
  __AddInlineStyle(edges.element, 'height', '420px')
  append(
    root,
    view(
      'header',
      text('title', 'Native useBounces'),
      text(
        'description',
        'Pull beyond both edges and watch bindscroll metrics.',
      ),
      view('metrics', ...stats, event),
    ),
    edges.element,
  )
  return disposeTogether(edges, scroll)
})
