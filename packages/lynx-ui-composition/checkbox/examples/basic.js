// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Checkbox/Basic/index.css'
import '../../../../apps/examples/Checkbox/shared/Checkmark/index.css'
import { hitSlop } from '../../../../apps/examples/Checkbox/shared/hitSlop.ts'
import { append, setText, styled, text, view } from '../../shared/elements.js'
import { canvas, example } from '../../shared/example.js'
import { createCheckbox } from '../index.js'

example(root => {
  function row(label, props) {
    const caption = text(props.disabled ? 'label disabled' : 'label', label)
    const control = createCheckbox({
      className: 'checkbox',
      indicatorClass: 'checkbox-indicator',
      label,
      hitSlop,
      mark: styled(
        view('checkmark'),
        'clip-path:path("M13.877 5.00927C13.9764 5.02014 14.0744 5.08364 14.2696 5.21142L14.8965 5.62256C15.0917 5.75038 15.1896 5.81406 15.2393 5.90088C15.283 5.97719 15.3015 6.06542 15.292 6.15283C15.2812 6.25227 15.2167 6.35018 15.0889 6.54541L10.3633 13.7632C10.341 13.7973 10.3207 13.8285 10.3018 13.8569L9.99807 14.3208C9.8205 14.592 9.52643 14.7646 9.20315 14.7886C8.87996 14.8125 8.56421 14.6849 8.34866 14.4429L7.96096 14.0083C7.94341 13.9887 7.92522 13.9672 7.9053 13.9448L5.08108 10.7739C4.92633 10.6001 4.8487 10.513 4.82327 10.4165C4.80096 10.3314 4.80593 10.2407 4.83792 10.1587C4.87429 10.0656 4.96185 9.98837 5.13577 9.83349L5.69632 9.33447C5.87059 9.17928 5.95795 9.10104 6.05471 9.07568C6.1397 9.05352 6.22973 9.05938 6.31155 9.09131C6.40465 9.12772 6.48265 9.21501 6.63772 9.38916L9.00003 12.0415L13.3467 5.40381C13.4743 5.20887 13.5383 5.11168 13.625 5.06201C13.7014 5.0183 13.7895 4.99975 13.877 5.00927Z")',
      ),
      ...props,
      onChange(checked) {
        if (props.checked !== undefined) {
          const name = checked ? 'Checked' : 'Unchecked'
          setText(caption, name)
          __SetAttribute(control.element, 'accessibility-label', name)
          control.setChecked(checked)
        }
      },
    })
    return view('row', control.element, caption)
  }
  append(
    canvas(root, 'ocean'),
    view(
      'section',
      text('title', 'Uncontrolled'),
      row('Uncontrolled Checkbox', { defaultChecked: true }),
    ),
    view(
      'section',
      text('title', 'Controlled'),
      row('Unchecked', { checked: false }),
    ),
    view(
      'section',
      text('title', 'Disabled'),
      row('Disabled', { disabled: true }),
      row('Disabled & Checked', { checked: true, disabled: true }),
    ),
  )
})
