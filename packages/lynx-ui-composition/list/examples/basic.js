// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/List/Basic/index.css'
import '../../../../apps/examples/List/shared/ListItemCard/index.css'
import { createButton } from '../../button/index.js'
import { append, styled, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createList } from '../index.js'

example(root => {
  const list = createList({
    className: 'list-container',
    data: ['header', ...Array.from({ length: 16 }, (_, i) => i), 'footer'],
    renderItem(item) {
      if (typeof item === 'string') return view('demo-' + item)
      const meta = view(
        'list-item-card-meta',
        text('list-item-card__title', 'List'),
        text('list-item-card__subtitle', '@lynx-js/lynx-ui'),
      )
      const center = view(
        'list-item-card-center',
        text('list-item-card__letter', item),
        meta,
      )
      return view(
        'list-item-card-container',
        styled(view('list-item-card', center), 'height:300px'),
      )
    },
  })
  let auto = false
  function action(label, variant, onClick) {
    return createButton({
      className: 'button' + variant,
      content: text('button-text' + variant, label),
      onClick,
    })
  }
  append(
    root,
    list.element,
    view(
      'button-container',
      action('scrollTo(index 7)', '', () => list.scrollTo(7, 'middle')),
      action('autoScroll()', ' neutral', () => {
        auto = !auto
        list.autoScroll('60px', auto)
      }),
      action(
        'getVisibleCells()',
        ' subtle',
        () => list.getVisibleCells(cells => console.info(cells)),
      ),
    ),
  )
  return list
})
