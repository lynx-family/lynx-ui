// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { createButton } from '../../../button/index.js'
import { setText, text, view } from '../../../shared/elements.js'
import { createSlider } from '../../index.js'

export const percent = value => Math.round(value * 100) + '%'
export function section(title, description, ...rows) {
  return view(
    'section',
    text('title', title),
    text('desc', description),
    ...rows,
  )
}
export function sliderControl(options) {
  return createSlider({
    className: 'slider-root',
    trackClass: 'slider-track',
    indicatorClass: 'slider-indicator',
    thumbClass: 'slider-thumb-wrapper',
    thumb: options.thumb ?? view('slider-thumb'),
    ...options,
  })
}
export function sliderRow(defaultValue, suffix = '', options = {}) {
  const format = value =>
    options.disabled ? 'Disabled' : percent(value) + suffix
  const label = text(
    options.disabled ? 'slider-label disabled' : 'slider-label',
    format(defaultValue),
  )
  const slider = sliderControl({
    defaultValue,
    onValueChange: value => setText(label, format(value)),
    ...options,
  })
  return {
    element: view('row', label, slider.element),
    destroy: slider.destroy,
  }
}
export function choices(className) {
  const entries = []
  function add(label, value, onClick) {
    const caption = text(className + '-label', label)
    let selected = false
    function paint(active) {
      selected = active
      const suffix = selected ? ' selected' : ''
      __SetClasses(button, className + suffix)
      __SetClasses(caption, className + '-label' + suffix)
    }
    const button = createButton({
      className,
      content: caption,
      onClick,
      onActiveChange: active => {
        if (!active && selected) paint(true)
      },
    })
    entries.push({ value, paint })
    return button
  }
  return {
    add,
    select(matches) {
      for (const entry of entries) entry.paint(matches(entry.value))
    },
  }
}
