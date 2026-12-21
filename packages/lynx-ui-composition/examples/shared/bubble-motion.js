// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { styled } from '../../shared/elements.js'
import { motion, spring } from '../../shared/motion.js'

export function bubbleMotion(content, scale, options) {
  const animation = motion([0], ([progress]) => {
    styled(
      content,
      'opacity:' + Math.max(0, Math.min(1, progress)) + ';transform:scale('
        + (scale + (1 - scale) * progress) + ')',
    )
  })
  return {
    enter() {
      animation.set([1], 420, t => spring(t * .42, options))
    },
    exit(done) {
      animation.set([0], 200, t => t * t, done)
    },
    destroy: animation.stop,
  }
}
