// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { one, raw, useControl } from '../shared/fixtures/jsx.js'

import { createSwipeAction } from './index.js'

export function SwipeAction(p) {
  const displayArea = one(p.displayArea, 'display')
  const actionArea = one(p.actionArea, 'action')
  return raw(
    useControl(
      () =>
        createSwipeAction({
          ...p,
          displayArea,
          actionArea,
          onAction: () => p.onAction?.(p.swipeActionId),
        }),
      [],
      p.ref,
    ).element,
  )
}
