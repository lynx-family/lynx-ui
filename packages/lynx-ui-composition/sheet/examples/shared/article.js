// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { chapters, insetBody, surfaceAction, surfacePanel } from './surface.js'
import { createButton } from '../../../button/index.js'
import { disposeTogether } from '../../../examples/shared/demo.js'
import { createScrollView } from '../../../scroll-view/index.js'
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
} from '../../../shared/elements.js'

export function article(root, launcher) {
  __SetClasses(root, 'demo-container article-stage lunaris-dark')
  let wide = false
  let target = 'content'
  let width = 0
  let height = 0
  const viewport = { width: 0, height: 0 }
  const insets = { top: 24, bottom: 16, right: 0 }
  function open(strategy) {
    target = strategy
    layout()
    sheet.open()
  }
  append(root, view('article-launcher-area', launcher(open)))
  const title = text('article-title', 'Folded layout')
  const toggle = text('surface-action-text', 'Unfold')
  const closeSlot = view('', surfaceAction('Close', () => sheet.close()))
  const toolbar = view(
    'article-toolbar',
    view('article-heading', title, closeSlot),
    view(
      'surface-controls',
      createButton({
        className: 'surface-action',
        content: toggle,
        onClick() {
          wide = !wide
          setText(title, wide ? 'Unfolded layout' : 'Folded layout')
          setText(toggle, wide ? 'Fold' : 'Unfold')
          layout()
        },
      }),
      surfaceAction('60%', () => sheet.snapTo(0)),
      surfaceAction('Fullscreen', () => sheet.snapTo(1)),
    ),
  )
  const scroll = createScrollView({
    enableNewArch: false,
    className: 'surface-scroll',
    content: chapters(),
  })
  const body = insetBody('article-body', [toolbar, scroll.element], insets)
  const sheet = surfacePanel(root, {
    viewport,
    body,
    scroll,
    positionerStyle: 'width:100%;height:100%',
    contentClass: 'article-sheet',
    snapPoints: ['60%', '100%'],
    springWidth: true,
    frame(width, amount) {
      const card = wide ? Math.min(664, Math.max(0, width - 32)) : width
      return {
        width: card + (width - card) * amount,
        bottom: wide ? 8 * (1 - amount) : 0,
        radius: 24 * (1 - amount),
        topOnly: !wide,
      }
    },
    nodes: [view('sheet-handle'), body.element],
  })
  const guide = attributes(view('article-safe-area'), { 'event-through': true })
  let safe = 0
  let toolbarWidth = 0
  function alignClose() {
    const gap = Math.max(0, (viewport.width - toolbarWidth) / 2)
    const extra = target === 'close' ? Math.max(0, safe - gap) : 0
    styled(closeSlot, 'margin-right:' + extra + 'px')
  }
  function layout() {
    const pane = wide ? width : Math.min(width * 0.8, 390)
    safe = wide ? Math.min(40, pane / 4) : 0
    viewport.width = pane - (target === 'sheet' ? safe : 0)
    viewport.height = height
    insets.right = target === 'content' ? safe : 0
    const left = (width - pane) / 2
    sheet.setPositioner(
      'left:' + left + 'px;top:0;width:' + viewport.width + 'px;height:'
        + height + 'px',
      height,
    )
    if (wide) {
      if (!__GetParent(guide)) append(sheet.element, guide)
      styled(guide, 'width:' + safe + 'px')
    } else if (__GetParent(guide)) __RemoveElement(sheet.element, guide)
    alignClose()
    sheet.redraw()
  }
  return disposeTogether(
    sheet,
    listen(root, 'layoutchange', event => {
      const size = detail(event)
      if (
        !(size.width > 0 && size.height > 0)
        || (size.width === width && size.height === height)
      ) return
      width = size.width
      height = size.height
      layout()
    }),
    listen(toolbar, 'layoutchange', event => {
      const next = detail(event).width
      if (next === toolbarWidth) return
      toolbarWidth = next
      alignClose()
      flush()
    }),
  )
}
