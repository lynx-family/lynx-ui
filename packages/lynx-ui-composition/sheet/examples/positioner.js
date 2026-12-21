// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Sheet/Positioner/index.css'
import { panel, scrollArea } from './shared/demo.js'
import { insetBody } from './shared/surface.js'
import { createButton } from '../../button/index.js'
import { disposeTogether, replaceChildren } from '../../examples/shared/demo.js'
import {
  append,
  attributes,
  detail,
  flush,
  listen,
  setText,
  styled,
  text,
  view,
} from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  const sides = ['bottom', 'top', 'left', 'right', 'start', 'end']
  let side = 'bottom'
  let nested = false
  let compact = false
  let show = false
  let index = 0
  let host = { width: 0, height: 0 }
  let controlsHeight = 0
  let sheet
  let key
  const size = text('size', '0 × 0')
  const caption = text('caption', 'Local pane')
  const actions = view('actions')
  const controls = view('controls', size, caption, actions)
  let pane
  append(root, controls)
  function button(label, onClick, disabled = false) {
    return createButton({
      className: 'action',
      content: text('action-label', label),
      onClick,
      disabled,
    })
  }
  function resize() {
    compact = !compact
    layout()
  }
  function layout() {
    const top = controlsHeight + 8
    const width = Math.round(
      Math.min(
        compact ? 220 : 300,
        Math.max(0, host.width - 48) * (compact ? 0.72 : 1),
      ),
    )
    const height = Math.max(
      0,
      Math.min(
        compact ? 320 : 480,
        (host.height - top - 8) * (compact ? 0.73 : 1),
      ),
    )
    const hasPane = width > 0 && height > 0
    const horizontal = side !== 'top' && side !== 'bottom'
    const extent = horizontal ? width : height
    const style = 'left:24px;top:' + top + 'px;width:' + width + 'px;height:'
      + height + 'px'
    setText(size, width + ' × ' + height)
    setText(
      caption,
      show && hasPane
        ? 'Snap: ' + Math.round(extent * (index ? 0.85 : 0.5)) + ' px'
        : 'Local pane',
    )
    replaceChildren(
      actions,
      button('Open', () => {
        index = 0
        show = true
        layout()
        sheet.open()
      }, !hasPane),
      button('Resize', resize),
      button(side, () => {
        side = sides[(sides.indexOf(side) + 1) % sides.length]
        layout()
      }, show),
      button(nested ? 'Scroll' : 'Touch', () => {
        nested = !nested
        layout()
      }, show),
    )
    const nextKey = style + side + nested
    if (nextKey !== key) {
      key = nextKey
      sheet?.destroy()
      sheet = undefined
      if (pane) __RemoveElement(root, pane)
      pane = attributes(view('pane', text('pane-label', 'Host pane')), {
        'user-interaction-enabled': false,
      })
      append(root, styled(pane, style))
      if (hasPane) {
        const scroll = nested
          ? scrollArea(
            'scroll',
            Array.from(
              { length: 16 },
              (_, i) => view('row', text('row-label', 'Item ' + (i + 1))),
            ),
            horizontal ? 'horizontal' : 'vertical',
          )
          : null
        const body = nested
          ? insetBody('', [scroll.element], { top: 64, left: 32, right: 32 }, {
            horizontal,
          })
          : null
        const content = body?.element
          ?? view(
            'panel',
            text('panel-label', 'Local snap points'),
            button('Expand to 85%', () => sheet.snapTo(1)),
            button('Resize pane', resize),
            button('Close', () => sheet.close()),
          )
        const controller = panel(root, {
          scroll,
          side,
          enableRTL: side === 'start' || side === 'end',
          snapPoints: ['50%', '85%'],
          viewportSize: extent,
          viewportStyle: style,
          className: '',
          backdropClass: 'backdrop',
          innerClass: '',
          contentClass: 'surface',
          surfaceStyle: 'position:relative;width:' + width
            + 'px;transform:translateY(-8px)',
          nodes: [view('handle'), content],
          onVisibleSize(visible, extent) {
            const fromLeft = side === 'left' || side === 'end'
            body?.update({
              extent,
              top: side === 'bottom' ? height - visible - 8 : 0,
              bottom: side === 'top' ? height - visible : 8,
              left: horizontal && !fromLeft ? width - visible : 0,
              right: horizontal && fromLeft ? width - visible : 0,
            })
          },
          onSnapChange(i) {
            if (i !== index) {
              index = i
              layout()
            }
          },
          onClose() {
            show = false
            index = 0
            layout()
          },
        })
        sheet = { ...controller, ...disposeTogether(controller, body) }
        if (show) sheet.snapTo(index, { animate: false })
      }
    }
    flush()
  }
  layout()
  return disposeTogether(
    () => sheet?.destroy(),
    listen(root, 'layoutchange', e => {
      const { width, height } = detail(e)
      if (
        host.width === Math.round(width) && host.height === Math.round(height)
      ) return
      host = { width: Math.round(width), height: Math.round(height) }
      layout()
    }),
    listen(controls, 'layoutchange', e => {
      const height = Math.ceil(detail(e).height)
      if (controlsHeight !== height) {
        controlsHeight = height
        layout()
      }
    }),
  )
})
