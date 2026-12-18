// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { flush, styled } from '../shared/elements.js'

export function createKeyboardResponder(options) {
  const info = LynxRuntime.getSystemInfo()
  const screen = info.pixelHeight / info.pixelRatio
    - (info.platform === 'Android'
      ? options.androidStatusBarPlusBottomBarHeight ?? 0
      : 0)
  const view = {}
  const scroll = {}
  const content = {}
  const spacer = {}
  let active
  let height = 0
  let translation = 0
  let revision = 0
  let blurTimer
  function translate(value) {
    if (value === translation) return
    translation = value
    styled(
      view.current,
      view.style + ';transition:transform '
        + (value ? '0.28s' : '0.2s') + ';transform:translateY(' + value + 'px)',
    )
    flush()
  }
  function adjust() {
    const id = ++revision
    if (!view.current) return
    if (!active?.current || !height) {
      if (spacer.current) {
        styled(spacer.current, 'width:1px;height:0')
        flush()
      } else translate(0)
      return
    }
    // Ignore measurements from a previous field, keyboard size or page.
    function rect(ref, done) {
      __InvokeUIMethod(ref.current, 'boundingClientRect', {
        relativeTo: 'screen',
        androidEnableTransformProps: true,
      }, result => {
        if (revision === id && result.code === 0 && result.data) {
          done(result.data)
        }
      })
    }
    const keyboardTop = screen - height
    rect(active, field => {
      const shift = keyboardTop - field.bottom + active.offset
      if (!scroll.current) {
        const next = translation + shift
        translate(options.forceAttach ? next : Math.min(0, next))
        return
      }
      rect(view, bounds => {
        rect(content, inner => {
          const extra = Math.max(0, bounds.bottom - keyboardTop)
          styled(spacer.current, 'width:1px;height:' + extra + 'px')
          flush()
          __InvokeUIMethod(scroll.current, 'scrollTo', {
            index: 0,
            offset: Math.max(0, bounds.top - inner.top - shift),
            smooth: true,
          }, () => {})
        })
      })
    })
  }
  const off = LynxRuntime.onMessage('lynx-ui.keyboard', event => {
    if (height === event.height) return
    height = event.height
    adjust()
  })
  return {
    view,
    scroll,
    content,
    spacer,
    focus(field) {
      if (blurTimer != null) clearTimeout(blurTimer)
      active = field
      adjust()
    },
    resize(field) {
      if (field === active) adjust()
    },
    blur(field) {
      if (active !== field) return
      revision++
      if (blurTimer != null) clearTimeout(blurTimer)
      // Native blur can precede the next field's focus in the same frame.
      blurTimer = setTimeout(() => {
        active = undefined
        adjust()
      }, 30)
    },
    destroy() {
      revision++
      if (blurTimer != null) clearTimeout(blurTimer)
      off()
    },
  }
}
