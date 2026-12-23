// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/DeferredComponent/shared/base.css'
import { createButton } from '../../button/index.js'
import { action, disposeTogether } from '../../examples/shared/demo.js'
import {
  append,
  attributes,
  detail,
  flush,
  listen,
  setText,
  styled,
  text,
  view,
} from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createDeferredComponent } from '../index.js'

example(root => {
  __AddClass(root, 'luna-gradient-berry')
  const meta = text('meta', '120 px estimate')
  const slot = attributes(styled(view(''), 'width:100%;min-height:120px'), {
    flatten: false,
  })
  let current
  function replay() {
    current?.destroy()
    setText(meta, '120 px estimate')
    let stop
    const deferred = createDeferredComponent(slot, {
      delayFrames: 30,
      placeholder: view(
        'placeholder',
        view('placeholder-mark'),
        text('placeholder-label', 'Preparing content'),
      ),
      render() {
        let expanded = false
        const label = text('action-button-label', 'Expand content')
        const content = view(
          'content',
          view(
            'status',
            view('status-dot'),
            text('status-label', 'Content mounted'),
          ),
          createButton({
            className: 'action-button',
            content: label,
            onClick() {
              expanded = !expanded
              __SetClasses(
                content,
                expanded ? 'content content-expanded' : 'content',
              )
              setText(label, expanded ? 'Collapse content' : 'Expand content')
              flush()
            },
          }),
        )
        stop = listen(content, 'layoutchange', e => {
          const { width, height } = detail(e)
          if (height > 0) {
            setText(
              meta,
              'Content layout: ' + Math.round(width) + ' × '
                + Math.round(height) + ' px',
            )
            flush()
          }
        })
        return content
      },
    })
    current = disposeTogether(deferred, () => stop?.())
    flush()
  }
  append(
    root,
    view(
      'canvas canvas-compact',
      view(
        'header',
        text('title', 'Frame delay'),
        text('description', 'The placeholder remains visible for 30 frames.'),
      ),
      action('action-button', 'action-button-label', 'Replay delay', replay),
      view(
        'panel panel-single',
        view('panel-header', text('label', 'Placeholder to content'), meta),
        slot,
      ),
    ),
  )
  replay()
  return { destroy: () => current.destroy() }
})
