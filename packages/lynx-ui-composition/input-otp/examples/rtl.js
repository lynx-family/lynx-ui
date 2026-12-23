// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.
// cspell:words أدخل اتجاه التحقق الحاوية الحقل الخارجية الصفحة

import '../../../../apps/examples/InputOTP/shared/base.css'
import '../../../../apps/examples/InputOTP/RTL/index.css'
import { codeField } from './shared/demo.js'
import { append, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  __SetClasses(root, 'demo-container rtl lunaris-dark')
  const otp = codeField({ length: 4, defaultValue: '6174' })
  append(
    root,
    view(
      'demo-card',
      text('title', 'أدخل رمز التحقق'),
      text('description', 'يرث الحقل اتجاه الصفحة من الحاوية الخارجية.'),
      otp.element,
    ),
  )
  return otp
})
