// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/LazyComponent/Basic/index.css'
import { createButton } from '../../button/index.js'
import { append, attributes, flush, text, view } from '../../shared/elements.js'
import { canvas, example } from '../../shared/example.js'
import { createLazyComponent } from '../index.js'

function render() {
  const item = view('lazy-item')
  for (let i = 0; i < 1000; i++) {
    append(item, attributes(view('lazy-item-cell'), { flatten: false }))
  }
  return item
}

function panel(lazy) {
  const preview = view('preview preview-dimmed')
  let child, control
  const button = createButton({
    className: 'button',
    content: text('button-text', lazy ? 'Lazy' : 'Non-lazy'),
    onClick() {
      if (child) {
        control?.destroy()
        __RemoveElement(preview, child)
        child = null
      } else {
        if (lazy) {
          control = createLazyComponent({
            render,
            estimatedStyle: 'width:100%;height:100%',
          })
        }
        child = lazy ? control.element : render()
        append(preview, child)
      }
      __SetClasses(preview, child ? 'preview' : 'preview preview-dimmed')
      flush()
    },
  })
  return {
    element: view('panel', button, preview),
    destroy: () => control?.destroy(),
  }
}
example(root => {
  const lazy = panel(true)
  append(
    canvas(root, 'berry'),
    text(
      'description',
      'Click the button. With \'Lazy\', the solid block appears after the border. With \'Non-lazy\', both appear at the same time.',
    ),
    view('panels', lazy.element, panel(false).element),
  )
  return lazy
})
