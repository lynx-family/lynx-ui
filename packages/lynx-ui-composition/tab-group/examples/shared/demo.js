// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { flush, text, view } from '../../../shared/elements.js'
import { createTabGroup } from '../../index.js'

export function tabStrip(data, options = {}) {
  const labels = data.map((item, i) =>
    text(
      i === (options.initialIndex ?? 0) ? 'tab-label selected' : 'tab-label',
      item.label,
    )
  )
  return createTabGroup({
    data,
    className: 'tabs',
    itemClass: 'tab-item',
    indicator: view('indicator', view('indicator-line')),
    renderItem: (_, i) => labels[i],
    ...options,
    onTabChanged(index) {
      labels.forEach((label, i) =>
        __SetClasses(label, i === index ? 'tab-label selected' : 'tab-label')
      )
      options.onTabChanged?.(index)
      flush()
    },
  })
}
