// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { styled, view } from '../shared/elements.js'
import { toggle } from '../shared/toggle.js'

export function createSwitch(options) {
  const { trackClass, thumbClass } = options
  return toggle(options, 'switch', [
    {
      className: trackClass,
      element: styled(view(trackClass), options.trackStyle),
    },
    { className: thumbClass, element: view(thumbClass) },
  ])
}
