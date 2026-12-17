// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { one, raw, useControl } from '../shared/fixtures/jsx.js'

import { createDraggable } from './index.js'

export const DraggableArea = 'view'
export function Draggable(p) {
  const content = one(p.children)
  return raw(
    useControl(() =>
      createDraggable({
        ...p,
        content,
        handle: content,
        bounds: {
          left: p.minTranslateX,
          top: p.minTranslateY,
          right: p.maxTranslateX,
          bottom: p.maxTranslateY,
        },
      })
    ).element,
  )
}
export const DraggableRoot = Draggable
