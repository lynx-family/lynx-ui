// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { anchor } from '../shared/anchor.js'

export function createTooltip(parent, options) {
  return anchor(parent, {
    show: options.visibleAtFirstRender !== false,
    arrowSize: 5,
    ...options,
  })
}
