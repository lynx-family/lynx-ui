// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { action } from '../../../examples/shared/demo.js'
import { createScrollView } from '../../../scroll-view/index.js'
import { append, styled, view } from '../../../shared/elements.js'
import { createSheet } from '../../index.js'

export function trigger(label, open) {
  return action('trigger-button', 'trigger-button-text', label, open)
}
export function snap(label, fn) {
  return action('snap-button', 'snap-button-text', label, fn)
}
export function closeButton(label, fn) {
  return action('action-button', 'action-button-text', label, fn)
}

export function panel(
  root,
  {
    innerClass = 'sheet-inner-content',
    innerStyle = '',
    scroll,
    nested = !!scroll,
    nodes,
    ...options
  },
) {
  const holder = view('')
  append(root, holder)
  const style = 'display:flex;flex-direction:column;'
    + (nested ? 'height:100%' : 'flex-shrink:0;height:max-content') + ';'
    + innerStyle
  const content = styled(view(innerClass, ...nodes), style)
  const controller = createSheet(holder, {
    className: 'sheet-viewport',
    backdropClass: 'sheet-overlay',
    contentClass: 'sheet-content',
    content,
    ...options,
    scroll,
  })
  return {
    ...controller,
    destroy() {
      controller.destroy()
      scroll?.destroy()
      __RemoveElement(root, holder)
    },
  }
}
export function scrollArea(className, content, scrollOrientation = 'vertical') {
  const scroll = createScrollView({
    // The old Android scroll view can fling while the panel still owns
    // this gesture. Keep the iOS scroll view used by the original Sheet.
    enableNewArch: LynxRuntime.getSystemInfo()?.platform === 'Android'
      ? undefined
      : false,
    className,
    content,
    scrollOrientation,
    bounces: true,
  })
  return scroll
}
export function gestureControls(
  first,
  go,
  last = 1,
  className = 'gesture-controls',
) {
  return view(className, snap(first, () => go(0)), snap('90%', () => go(last)))
}
