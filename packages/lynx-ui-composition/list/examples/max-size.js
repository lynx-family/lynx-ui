// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.
// cspell:words LYNXUI

import '../../../../apps/examples/List/shared/ListItemCard/index.css'
import '../../../../apps/examples/List/MaxSize/index.css'
import { append, styled, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createList } from '../index.js'

example(root => {
  __SetClasses(root, 'container lunaris-dark')
  const list = createList({
    className: 'list-container',
    data: [...'LYNXUI', 'footer'],
    getKey: item => item,
    style: 'height:500px',
    renderItem(letter, index) {
      const height = letter === 'footer' ? 200 : (index % 2 === 0 ? 360 : 240)
      return view(
        'list-item-card-container',
        styled(
          view(
            'list-item-card',
            view(
              'list-item-card-center',
              text('list-item-card__letter', letter),
              view(
                'list-item-card-meta',
                text('list-item-card__title', 'List'),
                text('list-item-card__subtitle', '@lynx-js/lynx-ui'),
              ),
            ),
          ),
          'height:' + height + 'px',
        ),
      )
    },
  })
  __SetID(list.element, 'listBasic')
  append(root, list.element)
  return list
})
