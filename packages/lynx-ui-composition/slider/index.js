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
    endThumb,
    endThumbClass = thumbClass,
    onDragging,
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
  const range = Array.isArray(defaultValue)
  const handles = [view(thumbClass, thumb)]
  if (range) handles.push(view(endThumbClass, endThumb))
  const rail = styled(
    view('', track, fill, ...handles),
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
  let startX
  let latest
  let rect
  let ended = false
  let active
  function normalize(next) {
    return clamp(
      step > 0
        ? Number((min + Math.round((next - min) / step) * step).toPrecision(15))
        : next,
      min,
      max,
    )
  }
  function setValue(next) {
    value = range
      ? [normalize(next[0]), normalize(next[1])].sort((a, b) => a - b)
      : normalize(next)
    const pct = v => 100 * (v - min) / (max - min)
    const positions = range ? value.map(v => pct(v)) : [pct(value)]
    const start = range ? positions[0] : 0
    const end = positions[positions.length - 1]
    const edge = enableRTL ? 'right' : 'left'
    styled(
      fill,
      'position:absolute;top:50%;margin-top:0;transform:translateY(-50%);'
        + edge + ':' + start + '%;width:' + (end - start) + '%',
    )
    handles.forEach((handle, i) => {
      const percent = positions[i]
      styled(
        handle,
        'position:absolute;z-index:1;top:50%;left:'
          + (enableRTL ? 100 - percent : percent)
          + '%;transform:translate(-50%,-50%)',
      )
    })
    __SetAttribute(element, 'accessibility-value', String(value))
  }
  setValue(defaultValue)
  function apply() {
    if (!rect?.width) return
    const token = generation
    const fraction = (latest - rect.left) / rect.width
    const target = min + (enableRTL ? 1 - fraction : fraction) * (max - min)
    const before = value
    if (range) {
      // Lock to the nearest handle for the whole gesture, including crossing.
      if (active === undefined) {
        const start = (startX - rect.left) / rect.width
        const initial = min + (enableRTL ? 1 - start : start) * (max - min)
        active = initial < (value[0] + value[1]) / 2
          ? 0
          : 1
      }
      setValue(
        active === 0
          ? [Math.min(target, value[1]), value[1]]
          : [value[0], Math.max(target, value[0])],
      )
    } else setValue(target)
    if (range ? before[active] !== value[active] : before !== value) {
      onValueChange?.(value)
    }
    flush()
    if (ended && token === generation) finish()
  }
  function finish() {
    const token = ++generation
    rect = null
    onDragging?.(value)
    if (generation === token) onValueCommit?.(value)
  }
  const stop = disabled ? () => {} : pan(element, {
    start({ x }) {
      startX = latest = x
      ended = false
      active = undefined
      rect = null
      const token = ++generation
      onDragging?.(value)
      if (generation !== token) return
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
    cancel: finish,
  })
  return {
    element,
    getValue: () => value,
    setValue(next) {
      generation++
      rect = null
      setValue(next)
      flush()
    },
    destroy() {
      generation++
      stop()
    },
  }
}
