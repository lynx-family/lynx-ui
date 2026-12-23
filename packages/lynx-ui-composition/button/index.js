// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { styled, variants, view } from '../shared/elements.js'
import { press } from '../shared/press.js'

// The node owns the listeners, so it can be passed directly to a trigger slot.
export function createButton(options) {
  const { className, style, content, disabled, onActiveChange } = options
  const node = styled(view(className, ...[].concat(content)), style)
  press(node, options, active => {
    variants(node, className, { active, disabled })
    onActiveChange?.(active)
  })
  return node
}
