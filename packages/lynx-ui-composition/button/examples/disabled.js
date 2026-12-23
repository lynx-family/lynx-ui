// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Button/Disabled/index.css'
import { append, flush, setText, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createButton } from '../index.js'

example(root => {
  __SetClasses(root, 'container lunaris-dark')
  let seconds = 5
  const timer = text('countdown-timer', seconds)
  append(
    root,
    append(
      text('countdown', 'This Button will be disabled after '),
      timer,
      __CreateRawText(' s'),
    ),
  )
  function button(disabled) {
    const content = view('button', text('text', 'Click Me!'))
    return createButton({
      className: 'button-root',
      disabled,
      content,
      onActiveChange: active =>
        __SetClasses(
          content,
          disabled ? 'button disabled' : (active ? 'button active' : 'button'),
        ),
      onClick: () => console.info('clicked'),
    })
  }
  const enabled = button(false)
  append(root, enabled)
  const interval = setInterval(() => {
    setText(timer, --seconds)
    if (!seconds) {
      clearInterval(interval)
      __RemoveElement(root, enabled)
      append(root, button(true))
    }
    flush()
  }, 1000)
  return { destroy: () => clearInterval(interval) }
})
