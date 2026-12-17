// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../apps/examples/Switch/Basic/index.css'
import { hitSlop } from '../../../apps/examples/Switch/shared/hitSlop.ts'
import { append, text, view } from '../shared/elements.js'
import { canvas, example } from '../shared/example.js'

import { createSwitch } from './index.js'

example(root => {
  function row(label, props) {
    const control = createSwitch({
      className: 'switch',
      trackClass: 'switch-track',
      thumbClass: 'switch-thumb',
      thumbMotion: { inset: 3, width: 22, pressedWidth: 33, travel: 20 },
      label,
      hitSlop,
      trackStyle: 'border-radius:9999px',
      ...props,
      onChange: next => control.setChecked(next),
    })
    return view(
      'section',
      view(
        'row',
        control.element,
        text(props.disabled ? 'label disabled' : 'label', label),
      ),
    )
  }
  const card = canvas(root, 'berry')
  append(
    card,
    row('Uncontrolled', {}),
    row('Controlled', { checked: true }),
    row('Disabled', { disabled: true, defaultChecked: true }),
  )
})
