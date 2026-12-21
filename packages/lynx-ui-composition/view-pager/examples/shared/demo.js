// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { disposeTogether } from '../../../examples/shared/demo.js'
import { detail, flush, listen } from '../../../shared/elements.js'

export function selectIndicator(items, active, base = 'indicator') {
  items.forEach((node, i) =>
    __SetClasses(node, base + (i === active ? ' active' : ''))
  )
  flush()
}
export function followHeight(pager, id, heights) {
  const node = pager.element
  __SetID(node, id)
  __AddInlineStyle(node, 'height', heights[0] + 'px')
  // cspell:words offsetchange
  const off = listen(node, 'offsetchange', event => {
    const offset = detail(event).offset
    const index = Math.floor(offset)
    if (!Number.isFinite(index) || index < 0 || index >= heights.length) return
    const height = heights[index]
      + (offset - index)
        * ((heights[index + 1] ?? heights[index]) - heights[index])
    __AddInlineStyle(node, 'height', height + 'px')
    flush()
  })
  return disposeTogether(off, pager)
}
