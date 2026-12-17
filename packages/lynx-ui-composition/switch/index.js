// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { attributes, styled, view } from '../shared/elements.js'
import { motion } from '../shared/motion.js'
import { toggle } from '../shared/toggle.js'

export function createSwitch(options) {
  const { trackClass, thumbClass, thumbMotion } = options
  const thumb = attributes(view(thumbClass), { flatten: false })
  let slide
  function paint({ checked, active }) {
    if (!thumbMotion) return
    const { inset, width, pressedWidth, travel, duration = 150 } = thumbMotion
    const size = active ? pressedWidth : width
    // Stretch inward on press. The outer edge stays pinned on either side.
    const target = [checked ? inset + travel + width - size : inset, size]
    if (slide) {
      slide.set(target, duration, t => 1 - (1 - t) ** 3)
    } else {
      slide = motion(target, ([left, w]) => {
        styled(
          thumb,
          'transition:none;width:' + w
            + 'px;transform:translateX(' + left + 'px)',
        )
      })
      slide.set(target)
    }
  }
  const control = toggle(options, 'switch', [
    {
      className: trackClass,
      element: attributes(styled(view(trackClass), options.trackStyle), {
        flatten: false,
      }),
    },
    { className: thumbClass, element: thumb, paint },
  ])
  return {
    ...control,
    destroy() {
      slide?.stop()
      control.destroy()
    },
  }
}
