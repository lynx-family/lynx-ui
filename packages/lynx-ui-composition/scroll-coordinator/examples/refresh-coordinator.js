// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/ScrollCoordinator/shared/base.css'
import { collection, refreshArea, storyList } from './shared/demo.js'
import { createButton } from '../../button/index.js'
import { action, disposeTogether } from '../../examples/shared/demo.js'
import {
  append,
  attributes,
  flush,
  setText,
  text,
  view,
} from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  const list = storyList('collection-list', false)
  const control = collection(root, 'Whole-page refresh', list.element)
  setText(control.description, '0 updates · none')
  const refresh = refreshArea(
    control.element,
    'collection',
    (count, source) =>
      setText(control.description, count + ' updates · ' + source),
  )
  __SetClasses(refresh.element, 'sc-coordinator')
  let enabled = true
  const label = text('sc-control-label', 'Disable refresh')
  function configure() {
    __SetAttribute(refresh.element, 'enable-refresh', enabled)
    attributes(control.element, {
      'refresh-mode': enabled ? 'fold' : 'none',
      bounces: enabled,
    })
    setText(label, enabled ? 'Disable refresh' : 'Enable refresh')
    flush()
  }
  configure()
  append(
    root,
    view(
      'sc-controls',
      action('sc-control', 'sc-control-label', 'Refresh now', () => {
        if (enabled) {
          __InvokeUIMethod(refresh.element, 'autoStartRefresh', {}, () => {})
        }
      }),
      createButton({
        className: 'sc-control',
        content: label,
        onClick() {
          enabled = !enabled
          configure()
        },
      }),
    ),
    view('sc-frame', refresh.element),
  )
  return disposeTogether(refresh, control, list)
})
