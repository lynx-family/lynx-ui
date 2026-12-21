// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { disposeTogether } from '../../../examples/shared/demo.js'
import { createScrollView } from '../../../scroll-view/index.js'
import {
  append,
  attributes,
  detail,
  listen,
  styled,
  view,
} from '../../../shared/elements.js'
import { createKeyboardResponder } from '../../keyboard.js'

export function keyboardPage(
  root,
  { className, scrolling = false, id = 'scrollview', height = '100%' },
) {
  const controller = createKeyboardResponder({
    androidStatusBarPlusBottomBarHeight: 74,
  })
  const controls = [controller]
  const outer = attributes(view(scrolling ? '' : className), { flatten: false })
  append(root, outer)
  controller.view.style = 'width:100%;height:' + height
  controller.view.current = styled(outer, controller.view.style)
  let content = outer
  if (scrolling) {
    content = attributes(
      styled(view(''), 'width:100%;display:linear;linear-orientation:vertical'),
      { flatten: false },
    )
    const scroll = createScrollView({
      className,
      style: 'width:100%;height:100%',
      content,
    })
    controls.push(scroll)
    __SetID(scroll.element, id)
    append(outer, scroll.element)
    controller.scroll.current = scroll.element
    controller.content.current = content
  }
  function field(render) {
    const current = attributes(view(''), {
      flatten: false,
      'ignore-focus': true,
    })
    const target = { current, offset: 0 }
    controls.push(listen(current, 'layoutchange', event => {
      const { height } = detail(event)
      if (height === target.height) return
      target.height = height
      controller.resize(target)
    }))
    const events = {
      onFocus: () => controller.focus(target),
      onBlur: () => controller.blur(target),
    }
    return append(current, render(events))
  }
  function use(control) {
    controls.push(control)
    return control.element
  }
  function finish(...nodes) {
    append(content, ...nodes)
    if (scrolling) {
      controller.spacer.current = view('')
      append(content, controller.spacer.current)
    }
    return disposeTogether(...controls)
  }
  return { field, use, finish }
}
