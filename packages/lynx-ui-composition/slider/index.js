// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  attributes,
  flush,
  measure,
  styled,
  variants,
  view,
} from '../shared/elements.js'
import { clamp, pan } from '../shared/pan.js'

export function createSlider(
  {
    className,
    trackClass,
    indicatorClass,
    thumbClass,
    thumb,
    min = 0,
    max = 1,
    step = 0,
    defaultValue = min,
    enableRTL = false,
    disabled,
    onValueChange,
    onValueCommit,
  },
) {
  if (max <= min) throw new RangeError('Expected max above min')
  const track = styled(
    view(trackClass),
    'position:absolute;left:0;top:50%;transform:translateY(-50%)',
  )
  const fill = view(indicatorClass)
  const handle = view(thumbClass, thumb)
  const rail = styled(
    view('', track, fill, handle),
    'position:relative;width:100%;height:100%;overflow:visible;z-index:0',
  )
  const element = attributes(view(className, rail), {
    accessible: true,
    'accessibility-traits': 'adjustable',
  })
  // The thumb is centered on the endpoints and extends beyond the track.
  styled(element, 'overflow:visible')
  variants(element, className, { disabled })
  let value
  let generation = 0
  let latest
  let rect
  let ended = false
  function setValue(next) {
    value = clamp(
      step > 0 ? min + Math.round((next - min) / step) * step : next,
      min,
      max,
    )
    const percent = 100 * (value - min) / (max - min)
    const edge = enableRTL ? 'right' : 'left'
    styled(
      fill,
      'position:absolute;top:50%;margin-top:0;transform:translateY(-50%);'
        + edge + ':0;width:' + percent + '%',
    )
    styled(
      handle,
      'position:absolute;z-index:1;top:50%;left:'
        + (enableRTL ? 100 - percent : percent)
        + '%;transform:translate(-50%,-50%)',
    )
    __SetAttribute(element, 'accessibility-value', String(value))
  }
  setValue(defaultValue)
  function apply() {
    if (!rect?.width) return
    const fraction = (latest - rect.left) / rect.width
    const before = value
    setValue(min + (enableRTL ? 1 - fraction : fraction) * (max - min))
    if (before !== value) onValueChange?.(value)
    flush()
    if (ended) onValueCommit?.(value)
  }
  const stop = disabled ? () => {} : pan(element, {
    start({ x }) {
      latest = x
      ended = false
      rect = null
      const token = ++generation
      measure(element, bounds => {
        if (generation !== token) return
        rect = bounds
        apply()
      })
    },
    move({ x }) {
      latest = x
      apply()
    },
    end({ x }) {
      latest = x
      ended = true
      apply()
    },
    cancel() {
      generation++
    },
  })
  return {
    element,
    getValue: () => value,
    setValue(next) {
      setValue(next)
      flush()
    },
    destroy() {
      generation++
      stop()
    },
  }
}
