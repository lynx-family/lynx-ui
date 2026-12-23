// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { text, view } from '../../shared/elements.js'

export function bounceTag(prefix, upper) {
  const kind = upper ? 'upper' : 'lower'
  const label = word => text(prefix + '__text-line', word)
  return view(
    prefix,
    view(
      prefix + '__surface ' + prefix + '__surface--' + kind,
      label(upper ? 'Start' : 'End'),
      label('Bounce'),
    ),
  )
}
