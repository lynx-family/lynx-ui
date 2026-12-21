// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Common/PreCommitHook/styles.css'
import { action } from '../../examples/shared/demo.js'
import { append, flush, listen, styled, text, view } from '../elements.js'
import { example } from '../example.js'

example(root => {
  const label = text('box-text', 'PreCommit')
  const box = view('box', label)
  function paint(original) {
    styled(box, 'background-color:' + (original ? 'var(--primary)' : '#00D0F1'))
    styled(label, 'color:' + (original ? 'var(--primary-content)' : '#ffffff'))
  }
  function key(kind, name) {
    return view(
      'legend-item',
      view('legend-swatch legend-swatch-' + kind),
      text('legend-label', name),
    )
  }
  append(
    root,
    box,
    text('tap-hint', 'Tap to restore original style'),
    view(
      'legend',
      key('original', 'Original'),
      key('pre-commit', 'Pre-commit'),
    ),
    action('redo-button', 'redo-button-label', 'Redo mount', () => {
      paint(false)
      flush()
    }),
  )
  // The initial render commits when this callback returns.
  paint(false)
  return {
    destroy: listen(box, 'tap', () => {
      paint(true)
      flush()
    }),
  }
})
