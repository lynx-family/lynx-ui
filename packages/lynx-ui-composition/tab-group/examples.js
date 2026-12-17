// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  jsx,
  one,
  provide,
  raw,
  useControl,
  useRef,
} from '../shared/fixtures/jsx.js'
import { ViewPager } from '../view-pager/examples.js'

import { createTabGroup } from './index.js'

const group = {}
export const TabsItem = 'view'
export const TabsIndicator = 'view'
export function TabsRoot(p) {
  const tabs = useRef({}).current
  tabs.props = p
  if (p.ref) {
    p.ref.current = { selectTab: (i, smooth) => tabs.bar?.select(i, smooth) }
  }
  return provide(group, tabs, p.children)
}
export function TabsPanel(p) {
  const tabs = group.current
  return jsx(ViewPager, {
    ...p,
    ref: tabs.pager ??= { current: null },
    onPageChange: event => tabs.bar.select(event.detail.index),
  })
}
export function TabsBar(p) {
  const tabs = group.current
  const data = p.data.map((item, index) => p.renderTabItem(item, index))
  const labels = data.map((el, i) => one(el.props.children, 'label' + i))
  const indicator = one(p.children, 'indicator')
  const { initialSelectIndex, selectBehavior, indicatorAnimation } = tabs.props
  tabs.bar = useControl(() =>
    createTabGroup({
      ...p,
      initialIndex: initialSelectIndex,
      indicator,
      itemClass: data[0]?.props.className,
      instant: selectBehavior === 'instant',
      indicatorAnimation,
      renderItem: (_, i) => labels[i],
      onClickItem: i => tabs.props.onClickItem?.(i),
      onTabChanged: i => {
        tabs.props.onTabChanged?.(i)
        tabs.pager?.current?.scrollToPage(i)
      },
    })
  )
  return raw(tabs.bar.element)
}
