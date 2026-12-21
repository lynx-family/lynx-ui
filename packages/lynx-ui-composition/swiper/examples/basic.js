// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Swiper/Basic/styles.css'
import '../../../../apps/examples/Swiper/Common/Button/styles.css'
import '../../../../apps/examples/Swiper/Common/Indicator/styles.css'
import '../../../../apps/examples/Swiper/Common/Card/styles.css'
import { createButton } from '../../button/index.js'
import { append, setText, styled, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createSwiper } from '../index.js'

example(root => {
  const data = [1, 2, 3, 4, 5]
  const widths = [250, 350, 400]
  const alignments = ['start', 'center', 'end']
  let size = 0
  let align = 1
  const widthLabel = text('sub-text', 'ItemWidth: 250')
  const alignLabel = text('sub-text', 'AlignType: center')
  const dots = data.map((_, i) =>
    view(i === 2 ? 'indicator-item active' : 'indicator-item')
  )
  const swiper = createSwiper({
    data,
    initialIndex: 2,
    blockNativeEvent: true,
    itemWidth: widths[size],
    spaceBetween: 16,
    align: alignments[align],
    duration: 500,
    renderItem: (_, index) =>
      styled(view('card', text('card-text', index)), 'height:250px'),
    onChange: current =>
      dots.forEach((dot, i) =>
        __SetClasses(
          dot,
          i === current ? 'indicator-item active' : 'indicator-item',
        )
      ),
  })
  function button(label, className, onClick, sub) {
    return createButton({
      className: 'button ' + className,
      content: styled(
        view('button-inner', text('text', label), sub),
        'display:flex;flex-direction:column',
      ),
      onClick,
    })
  }
  append(
    root,
    view('top-area'),
    view('content-area', swiper.element, view('indicator-container', ...dots)),
    view(
      'operation',
      button('SwipePrev', 'expand', swiper.swipePrev),
      button('SwipeNext', 'expand primary', swiper.swipeNext),
    ),
    view(
      'sub-operation',
      button('Change Item Width', '', () => {
        size = (size + 1) % widths.length
        setText(widthLabel, 'ItemWidth: ' + widths[size])
        swiper.update({ itemWidth: widths[size] })
      }, widthLabel),
      button('Change Align Type', '', () => {
        align = (align + 1) % alignments.length
        setText(alignLabel, 'AlignType: ' + alignments[align])
        swiper.update({ align: alignments[align] })
      }, alignLabel),
    ),
  )
  return swiper
})
