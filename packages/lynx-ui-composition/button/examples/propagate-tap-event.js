// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Button/PropagateTapEvent/index.css'
import { formatTime } from '../../../../apps/examples/Button/PropagateTapEvent/utils/log.ts'
import { replaceChildren } from '../../examples/shared/demo.js'
import { append, flush, listen, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createButton } from '../index.js'

example(root => {
  __SetClasses(root, 'container lunaris-dark')
  const list = view('log-list', text('log-empty', 'No events yet.'))
  let sequence = 0
  function log(message) {
    console.info(message)
    if (sequence === 0) replaceChildren(list)
    const rows = __GetChildren(list)
    if (rows.length === 8) __RemoveElement(list, rows[0])
    append(
      list,
      view(
        'log-row',
        text('log-meta', '#' + (++sequence) + ' ' + formatTime(Date.now())),
        text('log-msg', message),
      ),
    )
    flush()
  }
  const content = view('button', text('text', 'Click Me!'))
  const button = createButton({
    className: 'button-root',
    content,
    onActiveChange: active =>
      __SetClasses(content, active ? 'button active' : 'button'),
    onClick: () => log('button clicked'),
  })
  const clear = createButton({
    content: view('log-clear-btn', text('log-clear-text', 'Clear')),
    onClick() {
      replaceChildren(list)
      log('log cleared')
    },
  })
  append(
    root,
    button,
    view(
      'log-panel',
      view('log-header', text('log-title', 'Event log'), clear),
      list,
    ),
  )
  return { destroy: listen(root, 'tap', () => log('container clicked')) }
})
