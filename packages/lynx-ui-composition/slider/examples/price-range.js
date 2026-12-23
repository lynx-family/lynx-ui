// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Slider/shared/base.css'
import '../../../../apps/examples/Slider/PriceRange/index.css'
import { choices } from './shared/demo.js'
import {
  INITIAL_RANGE,
  MAX_PRICE,
  MIN_PRICE,
  VEHICLE_PRESET_ROWS,
  formatPriceRange,
  ratioToPrice,
  toSliderRange,
} from '../../../../apps/examples/Slider/PriceRange/data.ts'
import {
  append,
  flush,
  setText,
  styled,
  text,
  view,
} from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createSlider } from '../index.js'

example(root => {
  __AddClass(root, 'luna-gradient-berry')
  const status = text('status', '')
  const amount = text('selection-value', '')
  const labels = [text('thumb-label', ''), text('thumb-label', '')]
  const thumb = i =>
    styled(view('', labels[i], view('thumb-dot')), 'width:100%;height:100%')
  const presets = choices('preset')
  function display(range, confirmed = false) {
    const prices = range.map(value => ratioToPrice(value))
    labels.forEach((label, i) => setText(label, '$' + prices[i]))
    setText(amount, formatPriceRange(prices))
    setText(
      status,
      confirmed
        ? 'Confirmed ' + formatPriceRange(prices)
        : 'Adjusting price range',
    )
    presets.select(pair => pair.every((v, i) => v === prices[i]))
    flush()
  }
  const slider = createSlider({
    className: 'slider',
    trackClass: 'slider-track',
    indicatorClass: 'slider-indicator',
    thumbClass: 'slider-thumb',
    thumb: thumb(0),
    endThumb: thumb(1),
    defaultValue: INITIAL_RANGE,
    step: 1 / (MAX_PRICE - MIN_PRICE),
    onDragging: display,
    onValueChange: display,
    onValueCommit: value => display(value, true),
  })
  const rows = VEHICLE_PRESET_ROWS.map(row =>
    view(
      'preset-row',
      ...row.map(({ label, prices }) =>
        presets.add(label + ' ' + formatPriceRange(prices), prices, () => {
          const range = toSliderRange(prices)
          slider.setValue(range)
          display(range, true)
        })
      ),
    )
  )
  append(
    root,
    view(
      'demo-canvas card',
      view('header', text('heading', 'Selected price range'), status),
      view('selection', text('selection-label', 'Price range'), amount),
      view(
        'slider-section',
        slider.element,
        view(
          'endpoints',
          text('endpoint', '$' + MIN_PRICE),
          text('endpoint', '$' + MAX_PRICE),
        ),
      ),
      view('preset-list', ...rows),
    ),
  )
  display(INITIAL_RANGE, true)
  return slider
})
