// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/LazyComponent/VisibilityMargin/index.css'
import {
  action,
  disposeTogether,
  replaceChildren,
} from '../../examples/shared/demo.js'
import { createScrollView } from '../../scroll-view/index.js'
import { append, flush, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createLazyComponent } from '../index.js'

example(root => {
  __AddClass(root, 'luna-gradient-berry')
  const columns = view('columns')
  let current
  function start() {
    current?.destroy()
    replaceChildren(columns)
    const controls = []
    const scrollers = [0, 200].map((margin, i) => {
      const scroll = createScrollView({ className: 'scrollview' })
      const viewport = scroll.element
      controls.push(scroll)
      __SetID(viewport, 'scrollview' + (i + 1))
      const label = margin
        ? 'bottom: 200px (preload before visible)'
        : 'bottom: 0px (mount when visible)'
      append(
        columns,
        view('column', view('info', text('info-text', label)), viewport),
      )
      for (let index = 0; index < 30; index++) {
        const item = createLazyComponent({
          viewport,
          margin,
          estimatedStyle: 'width:100%;height:300px',
          render: () =>
            view(
              index === 29 ? 'item item-end' : 'item',
              text('item-text', 'Item'),
              ...Array.from({ length: 5 }, () => view('item-sub-block')),
            ),
        })
        append(viewport, item.element)
        controls.push(item)
      }
      return viewport
    })
    const timer = setTimeout(() => {
      for (const node of scrollers) {
        __InvokeUIMethod(
          node,
          'autoScroll',
          { rate: 3000, start: true },
          () => {},
        )
      }
    }, 1000)
    current = disposeTogether(() => clearTimeout(timer), ...controls)
    flush()
  }
  append(
    root,
    view(
      'canvas',
      view(
        'toolbar',
        action('restart-button', 'restart-button-text', 'Run Again', start),
      ),
      text(
        'description',
        'Compare LazyComponent visibility margin: the right column uses `bottom=200px`, so items mount up to 200px before entering the viewport.',
      ),
      columns,
    ),
  )
  start()
  return { destroy: () => current.destroy() }
})
