// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/InputOTP/Basic/index.css'
import { append, setText, styled, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createInputOTP } from '../index.js'

example(root => {
  __AddClass(root, 'luna-gradient-berry')
  const status = text('status', '6 characters remaining')
  const otp = createInputOTP({
    length: 6,
    autoFocus: true,
    className: 'otp-field',
    slotClass: 'otp-slot',
    onChange: code =>
      setText(
        status,
        code.length === 6
          ? 'Code ready to verify'
          : (6 - code.length) + ' characters remaining',
      ),
  })
  append(
    root,
    styled(
      view(
        'demo-card',
        text('eyebrow', 'Account security'),
        text('title', 'Enter the 6-character code'),
        text(
          'description',
          'We sent a verification code to your trusted device.',
        ),
        otp.element,
        status,
      ),
      'display:flex;flex-direction:column',
    ),
  )
  return otp
})
