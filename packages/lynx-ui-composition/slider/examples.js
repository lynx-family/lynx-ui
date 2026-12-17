// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { view } from '../shared/elements.js'
import {
  nodes,
  part,
  raw,
  useControl,
  useLatest,
  values,
} from '../shared/fixtures/jsx.js'

import { createSlider } from './index.js'

export const SliderTrack = 'slider-track'
export const SliderIndicator = 'slider-indicator'
export const SliderThumb = 'slider-thumb'
export function SliderRoot(p) {
  const track = part(p.children, SliderTrack)
  const fill = part(p.children, SliderIndicator)
  const thumbs = values(track?.children).filter(v => v.type === SliderThumb)
  const children = thumbs.map((item, i) =>
    nodes(item.props.children, 'thumb' + i)
  )
  const state = useLatest(p)
  const api = useControl(
    () => {
      const options = {
        ...p,
        trackClass: track?.className,
        indicatorClass: fill?.className,
        thumbClass: thumbs[0]?.props.className,
        thumb: children[0]?.length > 1
          ? view('', ...children[0])
          : children[0]?.[0],
        endThumbClass: thumbs[1]?.props.className,
        endThumb: children[1]?.length > 1
          ? view('', ...children[1])
          : children[1]?.[0],
        onDragging: () => state.current.onDragging?.(),
        defaultValue: p.value ?? p.defaultValue,
        onValueChange: value => state.current.onValueChange?.(value),
        onValueCommit: value => state.current.onValueCommit?.(value),
      }
      const control = createSlider(options)
      return control
    },
    [p.disabled],
    p.ref,
  )
  if (p.value !== undefined) api.setValue(p.value)
  return raw(api.element)
}
