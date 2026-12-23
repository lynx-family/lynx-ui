// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { attributes, styled, view } from '../shared/elements.js'
import { toggle } from '../shared/toggle.js'

export function createSwitch(options) {
  const { trackClass, thumbClass } = options
  // Keep both layers native so the example's CSS transitions can interpolate
  // the thumb width and transform together, including interrupted presses.
  return toggle(options, 'switch', [
    {
      className: trackClass,
      element: attributes(styled(view(trackClass), options.trackStyle), {
        flatten: false,
      }),
    },
    {
      className: thumbClass
        ?? (options.thumb && __GetClasses(options.thumb).join(' ')),
      element: attributes(options.thumb ?? view(thumbClass), {
        flatten: false,
      }),
    },
  ])
}
