// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/InputOTP/shared/base.css'
import '../../../../apps/examples/InputOTP/KeyboardAware/index.css'
import { codeField } from './shared/demo.js'
import { keyboardPage } from '../../input/examples/shared/responder.js'
import { setText, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  __AddClass(root, 'luna-gradient-berry')
  const page = keyboardPage(root, { className: 'responder' })
  const status = text('status', '6 digits remaining')
  return page.finish(
    view('spacer'),
    view(
      'intro',
      text('eyebrow', 'Keyboard avoidance'),
      text('title', 'Confirm your identity'),
      text(
        'description',
        'Tap the code field near the bottom. The focused field stays above the software keyboard as the page moves.',
      ),
    ),
    page.field(events => {
      const otp = codeField({
        ...events,
        onChange: value =>
          setText(
            status,
            value.length === 6
              ? 'Code complete'
              : (6 - value.length) + ' digits remaining',
          ),
      })
      return view(
        'card',
        text('label', 'Verification code'),
        text('hint', 'Enter the 6-digit code'),
        page.use(otp),
        status,
      )
    }),
  )
})
