// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { createScrollView } from '../scroll-view/index.js'
import { styled, view } from '../shared/elements.js'
import {
  jsx,
  provide,
  raw,
  useControl,
  useLatest,
  useRef,
} from '../shared/fixtures/jsx.js'

import { createSortable } from './index.js'

export const SortableItem = 'view'
const handleScope = {}
export function SortableItemArea(p) {
  return jsx('view', { ...p, ref: handleScope.current })
}
export function SortableRoot(p) {
  const data = useRef(p.data).current
  const state = useLatest(p)
  const rows = data.map((item, i) => {
    let entry = p.children(item, i)
    if (typeof entry.type === 'function') entry = entry.type(entry.props)
    const parts = entry.props
    const handle = {}
    const content = provide(handleScope, handle, parts.children, 'item' + i)
    return { parts, handle, content: content.map(item => item.element) }
  })
  const sort = useControl(() => {
    let scroll
    const group = createSortable({
      onDragChange: dragging => {
        scroll?.setEnabled(!dragging)
        if (dragging) state.current.onSortStart?.()
      },
      data,
      className: p.scrollableContentClassName ?? p.className,
      itemHeight: p.itemHeight,
      scrollElement: () =>
        scroll?.element ?? (p.scrollableBoundaryId
          ? __QuerySelector(
            __GetPageElement(),
            '#' + p.scrollableBoundaryId,
            {},
          )
          : undefined),
      scrollableStickyUpperOffset: p.scrollableStickyUpperOffset,
      scrollableStickyLowerOffset: p.scrollableStickyLowerOffset,
      renderItem: (_, i) => {
        const { parts, content } = rows[i]
        const element = view(parts.className, ...content)
        const handle = rows[i].handle.current
        return {
          element,
          handle,
          disabled: parts.disabled || p.enableSorting === false,
        }
      },
      onSortEnd: items => state.current.onSortEnd?.(items),
    })
    if (p.as !== 'ScrollView') {
      styled(group.element, 'width:100%;display:flex;flex-direction:column')
    }
    if (p.boundaryId) __SetID(group.element, p.boundaryId)
    if (p.as !== 'ScrollView') return group
    scroll = createScrollView({
      content: group.element,
      className: p.scrollableClassName,
    })
    if (p.scrollableBoundaryId) __SetID(scroll.element, p.scrollableBoundaryId)
    return {
      element: scroll.element,
      destroy() {
        scroll.destroy()
        group.destroy()
      },
    }
  })
  return raw(sort.element)
}
