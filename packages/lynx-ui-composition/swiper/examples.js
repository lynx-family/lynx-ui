// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { styled } from '../shared/elements.js'
import {
  css,
  one,
  raw,
  useControl,
  useEffect,
  useLatest,
} from '../shared/fixtures/jsx.js'

import { createSwiper } from './index.js'

export const SwiperItem = p => p.children
export function Swiper(p) {
  const current = useLatest(p)
  const layout = [p.data.length, p.loop, p.RTL, p.itemHeight]
  const group = 'items-' + layout.join('-') + '-'
  const items = p.data.map((item, index) =>
    one(p.children({ index, item }), group + index)
  )
  const { align = 'center', spaceBetween = 0 } = p.modeConfig ?? {}
  const api = useControl(
    () => {
      const control = createSwiper({
        ...p,
        align,
        spaceBetween,
        renderItem: (_, i) => items[i],
        onChange: i => current.current.onChange?.(i),
        rtl: !!p.RTL,
        customAnimation: p['main-thread:customAnimation'],
      })
      styled(
        control.element,
        'width:' + (p.containerWidth ? p.containerWidth + 'px' : '100%')
          + ';height:' + (p.itemHeight ? p.itemHeight + 'px' : 'max-content')
          + ';overflow:visible;' + css(p.style),
      )
      return control
    },
    layout,
    p.ref,
  )
  useEffect(() => {
    api.update({ align, itemWidth: p.itemWidth })
  }, [api, align, p.itemWidth])
  useEffect(() => {
    if (!p.autoPlay || items.length < 2) return
    let timer
    function advance() {
      api.swipeNext()
      timer = setTimeout(advance, p.autoPlayInterval ?? 3000)
    }
    timer = setTimeout(advance, p.autoPlayInterval ?? 3000)
    return () => clearTimeout(timer)
  }, [api, p.autoPlay, p.autoPlayInterval])
  return raw(api.element)
}
