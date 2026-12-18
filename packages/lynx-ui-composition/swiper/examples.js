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
  useRef,
} from '../shared/fixtures/jsx.js'

import { createSwiper } from './index.js'

export const SwiperItem = p => p.children
export function Swiper(p) {
  const current = useLatest(p)
  const selected = useRef(p.initialIndex ?? 0)
  const layout = [
    p.data.length,
    p.loop,
    p.RTL,
    p.itemHeight,
    p.bounceConfig?.enable,
  ]
  const group = 'items-' + layout.join('-') + '-'
  const items = p.data.map((item, index) =>
    one(p.children({ index, item }), group + index)
  )
  const { align = 'center', spaceBetween = 0 } = p.modeConfig ?? {}
  const config = p.bounceConfig
  const bounceConfig = config?.enable
    ? {
      ...config,
      startBounceItem: one(config.startBounceItem, group + 'start'),
      endBounceItem: one(config.endBounceItem, group + 'end'),
      onStartBounceItemBounce: event =>
        current.current.bounceConfig?.onStartBounceItemBounce?.(event),
      onEndBounceItemBounce: event =>
        current.current.bounceConfig?.onEndBounceItemBounce?.(event),
    }
    : undefined
  const api = useControl(
    () => {
      const control = createSwiper({
        ...p,
        align,
        spaceBetween,
        renderItem: (_, i) => items[i],
        initialIndex: selected.current,
        bounceConfig,
        onChange: i => {
          selected.current = i
          current.current.onChange?.(i)
        },
        rtl: !!p.RTL,
        customAnimation: p['main-thread:customAnimation'],
      })
      selected.current = control.getIndex()
      return control
    },
    layout,
    p.ref,
  )
  useEffect(() => {
    styled(
      api.element,
      'width:' + (p.containerWidth ? p.containerWidth + 'px' : '100%')
        + ';height:' + (p.itemHeight ? p.itemHeight + 'px' : 'max-content')
        + ';overflow:visible;' + css(p.style),
    )
    api.update({ align, itemWidth: p.itemWidth })
  }, [api, align, p.itemWidth, p.containerWidth, css(p.style)])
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
