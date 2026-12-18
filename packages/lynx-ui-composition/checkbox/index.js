// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { view } from '../shared/elements.js'
import { toggle } from '../shared/toggle.js'

export function createCheckbox(options) {
  const { indicatorClass, mark } = options
  if (options.indeterminate) options = { ...options, checked: 'indeterminate' }
  return toggle(options, 'checkbox', [{
    element: view(indicatorClass, mark),
    className: indicatorClass,
    mark,
  }])
}
