// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Dialog/TimingRace/index.css'
import { createButton } from '../../button/index.js'
import {
  action,
  disposeTogether,
  replaceChildren,
} from '../../examples/shared/demo.js'
import { append, flush, setText, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createDialog } from '../index.js'

example(root => {
  const events = ['Ready']
  const log = view('event-log', text('event-text', 'Ready'))
  let sequence = 0
  let taps = 0
  const counter = text('probe-button-text', 'Page taps: 0')
  const timers = new Set()
  function record(message) {
    events.unshift((++sequence) + '. ' + message)
    if (events.length > 8) events.pop()
    replaceChildren(log, ...events.map(line => text('event-text', line)))
    flush()
  }
  function cancel() {
    for (const timer of timers) clearTimeout(timer)
    timers.clear()
  }
  function schedule(delay, run) {
    const timer = setTimeout(() => {
      timers.delete(timer)
      run()
    }, delay)
    timers.add(timer)
  }
  function request(show, source) {
    record(source + ': show=' + show)
    dialog.update(show)
  }
  function reopen() {
    cancel()
    request(false, 'close')
    schedule(200, () => request(true, 'reopen after 200ms'))
  }
  function probe() {
    cancel()
    taps = 0
    setText(counter, 'Page taps: 0')
    record('overlay probe started')
    request(true, 'probe open')
    schedule(120, () => request(false, 'probe close before enter'))
    schedule(320, () => request(true, 'probe reopen'))
    schedule(430, () => request(false, 'probe final close'))
    schedule(760, () => record('tap page probe now'))
  }
  const trigger = view('demo-button', text('demo-button-text', 'Open'))
  const holder = view('')
  const close = view(
    'dialog-action dialog-action-muted',
    text('dialog-action-text', 'Close'),
  )
  const content = view(
    'dialog-content',
    view(
      'dialog-body',
      text('dialog-title', 'Dialog timing probes'),
      text(
        'dialog-desc',
        'Use these actions to interrupt enter and exit transitions.',
      ),
    ),
    view(
      'dialog-actions',
      action(
        'dialog-action',
        'dialog-action-text',
        'Option: reopen 200ms',
        reopen,
      ),
      close,
    ),
  )
  const dialog = createDialog(holder, {
    className: 'dialog-viewport',
    contentClass: 'dialog-content',
    backdropClass: 'dialog-backdrop',
    trigger,
    close,
    content,
    onOpen() {
      record('onShowChange: show=true')
      record('onOpen')
    },
    onClose() {
      record('onShowChange: show=false')
      record('onClose')
    },
  })
  append(
    root,
    view(
      'toolbar',
      trigger,
      holder,
      action('demo-button', 'demo-button-text', 'Close/reopen', reopen),
      action('demo-button', 'demo-button-text', 'Overlay probe', probe),
      createButton({
        className: 'probe-button',
        content: counter,
        onClick() {
          setText(counter, 'Page taps: ' + (++taps))
          record('page probe tapped')
        },
      }),
    ),
    log,
  )
  return disposeTogether(cancel, dialog)
})
