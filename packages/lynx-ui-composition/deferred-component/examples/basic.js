// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/DeferredComponent/shared/base.css'
import { createButton } from '../../button/index.js'
import {
  append,
  attributes,
  flush,
  setText,
  text,
  view,
} from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createDeferredComponent } from '../index.js'

function render() {
  const cells = view('cells')
  for (let i = 0; i < 300; i++) {
    append(cells, attributes(view('cell'), { flatten: false }))
  }
  return view(
    'content content-fill',
    view('status', view('status-dot'), text('status-label', 'Mounted')),
    cells,
  )
}

example(root => {
  __AddClass(root, 'luna-gradient-berry')
  const label = text('action-button-label', 'Hide content')
  const previews = [view('preview'), view('preview')]
  function panel(i, title, meta) {
    return view(
      'panel',
      view('panel-header', text('label', title), text('meta', meta)),
      previews[i],
    )
  }
  let controls = []
  function toggle() {
    if (controls.length > 0) {
      controls.forEach(control => control.destroy())
      controls = []
    } else {
      controls = [
        createDeferredComponent(previews[0], {
          render,
          placeholder: view(
            'placeholder',
            text('placeholder-label', 'Waiting for layout'),
          ),
        }),
        createDeferredComponent(previews[1], { render, delayFrames: 0 }),
      ]
    }
    setText(label, controls.length > 0 ? 'Hide content' : 'Show content')
    flush()
  }
  append(
    root,
    view(
      'canvas',
      view(
        'header',
        text('title', 'Deferred mount'),
        text(
          'description',
          'Compare the default delay with immediate rendering.',
        ),
      ),
      createButton({
        className: 'action-button',
        content: label,
        onClick: toggle,
      }),
      view(
        'comparison',
        panel(0, 'Default', '1 frame'),
        panel(1, 'Immediate', '0 frames'),
      ),
    ),
  )
  toggle()
  return { destroy: () => controls.forEach(control => control.destroy()) }
})
