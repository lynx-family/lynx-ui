// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/InputOTP/shared/base.css'
import '../../../../apps/examples/InputOTP/Capabilities/index.css'
import { codeField } from './shared/demo.js'
import { INPUT_TYPE_FIXTURES } from '../../../../apps/examples/InputOTP/Capabilities/data.ts'
import { keyboardPage } from '../../input/examples/shared/responder.js'
import { append, flush, setText, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  const page = keyboardPage(root, {
    className: 'scroll',
    scrolling: true,
    id: 'input-otp-capabilities',
  })
  const content = view(
    'content',
    text('page-title', 'InputOTP capabilities'),
    text(
      'page-description',
      'Headless composition for verification codes and PINs.',
    ),
  )
  function section(title, build, meta) {
    const label = text('section-title', title)
    const header = meta ? view('section-heading', label, meta) : label
    append(
      content,
      page.field(events => {
        function code(options) {
          const field = codeField({
            ...events,
            ...options,
            onChange(next) {
              if (options.value !== undefined) field.syncValue(next)
              options.onChange?.(next)
            },
          })
          return page.use(field)
        }
        return view('section', header, ...build(code))
      }),
    )
  }
  const status = text('section-meta', 'Value: 65')
  section(
    'Controlled numeric value',
    code => [code({
      value: '65',
      onChange: next => setText(status, 'Value: ' + next),
      onComplete: next => {
        setText(status, 'Complete: ' + next)
        flush()
      },
    })],
    status,
  )
  const compact = { length: 4, className: 'otp-field compact' }
  section(
    'Accepted character sets',
    code =>
      INPUT_TYPE_FIXTURES.map(({ label, inputType, defaultValue }) =>
        view(
          'type-row',
          text('row-label', label),
          code({ ...compact, inputType, defaultValue }),
        )
      ),
  )
  section(
    'Field and slot render props',
    code => [
      code({
        className: 'render-field',
        length: 5,
        defaultValue: 'A1',
        inputType: 'alphanumeric',
        showState: true,
      }),
    ],
  )
  section(
    'Disabled and invalid states',
    code => [
      view(
        'state-grid',
        view(
          'state-column',
          text('row-label', 'Disabled'),
          code({ ...compact, disabled: true, defaultValue: '6514' }),
        ),
        view(
          'state-column',
          text('row-label error-text', 'Invalid'),
          code({ ...compact, invalid: true, defaultValue: '6174' }),
        ),
      ),
    ],
  )
  section('Masking and separators', code => [
    view(
      'type-row',
      text('row-label', 'Masked'),
      code({ ...compact, masked: true, defaultValue: '6514' }),
    ),
    view(
      'type-row',
      text('row-label', 'Grouped'),
      code({
        className: 'otp-field grouped',
        grouped: true,
        defaultValue: '651468',
      }),
    ),
  ])
  const remaining = text('section-meta', '6 remaining')
  section(
    'Keyboard avoidance in ScrollView',
    code => [code({
      onChange: next => setText(remaining, (6 - next.length) + ' remaining'),
    })],
    remaining,
  )
  return page.finish(content)
})
