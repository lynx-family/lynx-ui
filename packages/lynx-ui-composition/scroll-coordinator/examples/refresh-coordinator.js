// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/ScrollCoordinator/shared/base.css'
import { collection, refreshLabel, storyList } from './shared/demo.js'
import { createButton } from '../../button/index.js'
import { action, disposeTogether } from '../../examples/shared/demo.js'
import { append, flush, setText, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  const list = storyList('collection-list', false)
  function status(count, source) {
    setText(control.description, count + ' updates · ' + source)
  }
  const refresh = refreshLabel('collection', (count, source) => {
    status(count, source)
    control.finishRefresh()
  }, status)
  const control = collection(root, 'Whole-page refresh', list.element, {
    refreshOptions: refresh.options,
  })
  status(0, 'none')
  let enabled = true
  const label = text('sc-control-label', 'Disable refresh')
  append(
    root,
    view(
      'sc-controls',
      action('sc-control', 'sc-control-label', 'Refresh now', () => {
        control.startRefresh()
      }),
      createButton({
        className: 'sc-control',
        content: label,
        onClick() {
          enabled = !enabled
          control.setRefreshEnabled(enabled)
          setText(label, enabled ? 'Disable refresh' : 'Enable refresh')
          flush()
        },
      }),
    ),
    view('sc-frame', control.element),
  )
  return disposeTogether(refresh, control, list)
})
