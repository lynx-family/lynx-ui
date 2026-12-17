// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { css, raw, useControl } from '../shared/fixtures/jsx.js'
import { useMount } from '../shared/fixtures/mount.js'

import { createLazyComponent } from './index.js'

export function LazyComponent(p) {
  const render = useMount(p.children)
  const lazy = useControl(() =>
    createLazyComponent({
      estimatedStyle: css(p.estimatedStyle),
      margin: Number.parseFloat(p.bottom) || 0,
      render,
    })
  )
  return raw(lazy.element)
}
