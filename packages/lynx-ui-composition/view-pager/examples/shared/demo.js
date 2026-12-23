// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { flush } from '../../../shared/elements.js'

export function selectIndicator(items, active, base = 'indicator') {
  items.forEach((node, i) =>
    __SetClasses(node, base + (i === active ? ' active' : ''))
  )
  flush()
}
