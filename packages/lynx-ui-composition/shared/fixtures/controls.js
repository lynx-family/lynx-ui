// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { demoSystem, useEffect } from './jsx.js'

export * from '../../button/examples.js'
export * from '../../checkbox/examples.js'
export * from '../../deferred-component/examples.js'
export * from '../../dialog/examples.js'
export * from '../../draggable/examples.js'
export * from '../../feed-list/examples.js'
export * from '../../form/examples.js'
export * from '../../input/examples.js'
export * from '../../input-otp/examples.js'
export * from '../../lazy-component/examples.js'
export * from '../../list/examples.js'
export * from '../../popover/examples.js'
export * from '../../radio-group/examples.js'
export * from '../../scroll-coordinator/examples.js'
export * from '../../scroll-view/examples.js'
export * from '../../sheet/examples.js'
export * from '../../slider/examples.js'
export * from '../../sortable/examples.js'
export * from '../../swipe-action/examples.js'
export * from '../../swiper/examples.js'
export * from '../../switch/examples.js'
export * from '../../tab-group/examples.js'
export * from '../../toast/examples.js'
export * from '../../tooltip/examples.js'
export * from '../../view-pager/examples.js'
export const screenWidth = demoSystem.pixelWidth / demoSystem.pixelRatio
export const screenHeight = demoSystem.pixelHeight / demoSystem.pixelRatio
export const usePreCommit = useEffect
export function interpolate(x, input, output, mode = 'clamp') {
  let i = 1
  while (i < input.length - 1 && x > input[i]) i++
  const progress = (x - input[i - 1]) / (input[i] - input[i - 1])
  const t = mode === 'extend' ? progress : Math.max(0, Math.min(progress, 1))
  return output[i - 1] + t * (output[i] - output[i - 1])
}
export const interpolateJS = interpolate
export function invokeById(id, method, options) {
  const node = __QuerySelector(__GetPageElement(), '#' + id, {})
  return new Promise((resolve, reject) => {
    if (!node) return reject(new Error('Missing element ' + id))
    __InvokeUIMethod(node, method, options, resolve)
  })
}
