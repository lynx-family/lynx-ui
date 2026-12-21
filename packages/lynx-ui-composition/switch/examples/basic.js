// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Switch/Basic/index.css'
import { hitSlop } from '../../../../apps/examples/Switch/shared/hitSlop.ts'
import {
  append,
  attributes,
  styled,
  text,
  view,
} from '../../shared/elements.js'
import { canvas, example } from '../../shared/example.js'
import { createSwitch } from '../index.js'

example(root => {
  function row(label, props) {
    // Keep the shadow on a child. On iOS a shadow on the translating layer
    // can leave a second thumb visible after the width transition ends.
    const face = attributes(view('switch-thumb'), { flatten: false })
    styled(
      face,
      'top:0;left:0;width:100%;height:100%;transform:none;transition:none',
    )
    const control = createSwitch({
      className: 'switch',
      trackClass: 'switch-track',
      thumbClass: 'switch-thumb',
      thumb: styled(
        view('', face),
        'box-shadow:none;background-color:transparent',
      ),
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
