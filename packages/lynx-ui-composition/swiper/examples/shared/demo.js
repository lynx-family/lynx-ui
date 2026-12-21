// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { createButton } from '../../../button/index.js'
import { replaceChildren, screenSize } from '../../../examples/shared/demo.js'
import {
  append,
  flush,
  setText,
  styled,
  text,
  view,
} from '../../../shared/elements.js'
import { clamp } from '../../../shared/pan.js'
import { createSwiper } from '../../index.js'

export function viewportWidth(padding = 32) {
  return (LynxRuntime.getGlobalProps().screenWidth ?? screenSize().width)
    - padding
}
export function slideCard(index, height = 250) {
  return styled(
    view('card', text('card-text', index)),
    'height:' + height + 'px',
  )
}
export function edgeLabel(label) {
  return view('bounce-item', text('bounce-item-text', label))
}
function operation(label, onClick, classes = '', caption = undefined) {
  const title = text('text', label)
  const inner = view('button-inner', title, caption)
  return createButton({
    className: 'button' + classes,
    content: inner,
    onClick,
    onActiveChange(active) {
      __SetClasses(
        inner,
        active ? 'button-inner button--active' : 'button-inner',
      )
      __SetClasses(title, active ? 'text text--active' : 'text')
      if (caption) {
        __SetClasses(caption, active ? 'sub-text subText--active' : 'sub-text')
      }
    },
  })
}
export function centeredScale(rtl) {
  const center = (viewportWidth(0) - 250) / 2
  return value => {
    const position = clamp(value, -1, 1)
    const x = (rtl ? -1 : 1) * (250 * position + center)
    return {
      transform: 'translateX(' + x + 'px) scale('
        + (1 - .2 * Math.abs(position)) + ')',
    }
  }
}
export function carousel(
  root,
  {
    count = 0,
    caption,
    controls = false,
    resize = false,
    appendItems = false,
    fit = false,
    autoPlay = false,
    contentClass = 'content-area',
    clip = false,
    ...options
  },
) {
  const stage = view(contentClass)
  const dots = view('indicator-container')
  append(root, view('top-area'), stage)
  const widths = [250, 350, 400]
  const alignments = ['start', 'center', 'end']
  let itemWidth = options.itemWidth ?? 250
  let align = options.align ?? 'center'
  let index = options.initialIndex ?? 0
  let current, timer
  let closed = false
  const sizeLabel = text('sub-text', '')
  const alignLabel = text('sub-text', '')
  const countLabel = text('sub-text', '')
  function select(value) {
    index = value
    __GetChildren(dots).forEach((node, i) =>
      __SetClasses(
        node,
        i === index ? 'indicator-item active' : 'indicator-item',
      )
    )
    flush()
  }
  function layout() {
    const width = fit ? itemWidth : options.containerWidth
    const height = options.itemHeight
    styled(
      current.element,
      'width:' + (width ? width + 'px' : '100%') + ';height:'
        + (height ? height + 'px' : 'max-content') + ';overflow:'
        + (clip ? 'hidden' : 'visible'),
    )
    current.update({ itemWidth, align })
    setText(sizeLabel, (fit ? 'Width: ' : 'ItemWidth: ') + itemWidth)
    setText(alignLabel, 'AlignType: ' + align)
    flush()
  }
  function mount(length) {
    if (closed) return
    count = length
    current?.destroy()
    const data = Array.from({ length: count }, (_, i) => i)
    current = createSwiper({
      duration: 500,
      renderItem: i => slideCard(i),
      ...options,
      data,
      align,
      itemWidth,
      initialIndex: index,
      onChange: select,
    })
    replaceChildren(stage, current.element, dots)
    replaceChildren(dots, ...data.map(() => view('indicator-item')))
    setText(countLabel, 'Current Length: ' + count)
    select(current.getIndex())
    layout()
  }
  mount(count)
  if (controls) {
    append(
      root,
      view(
        'operation',
        operation('SwipePrev', () => current.swipePrev(), ' expand'),
        operation('SwipeNext', () => current.swipeNext(), ' expand primary'),
      ),
    )
  }
  if (resize) {
    append(
      root,
      view(
        'sub-operation',
        operation(
          fit ? 'Update Container Width' : 'Change Item Width',
          () => {
            itemWidth = widths[(widths.indexOf(itemWidth) + 1) % widths.length]
            layout()
          },
          '',
          sizeLabel,
        ),
        operation(
          'Change Align Type',
          () => {
            align =
              alignments[(alignments.indexOf(align) + 1) % alignments.length]
            layout()
          },
          '',
          alignLabel,
        ),
        appendItems
          ? operation(
            'Add List Item',
            () => {
              if (count < 8) mount(count + 1)
            },
            '',
            countLabel,
          )
          : null,
      ),
    )
  }
  if (caption) {
    append(root, view('demo-status', text('demo-status-text', caption)))
  }
  if (appendItems) timer = setTimeout(() => mount(4), 1000)
  const play = autoPlay
    ? setInterval(() => {
      if (!closed && count > 1) current.swipeNext()
    }, 3000)
    : undefined
  return {
    destroy() {
      closed = true
      if (timer != null) clearTimeout(timer)
      if (play != null) clearInterval(play)
      current.destroy()
    },
  }
}
