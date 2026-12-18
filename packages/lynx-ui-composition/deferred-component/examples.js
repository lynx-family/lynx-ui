// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { attributes, detail, listen, styled, view } from '../shared/elements.js'
import { css, one, raw, useControl, useLatest } from '../shared/fixtures/jsx.js'
import { useMount } from '../shared/fixtures/mount.js'

import { createDeferredComponent } from './index.js'

export function DeferredComponent(p) {
  const render = useMount(p.children, p.delayFrames < 1)
  const state = useLatest(p)
  const placeholder = one(p.placeholder, 'placeholder')
  const deferred = useControl(() => {
    const element = attributes(styled(view(''), css(p.estimatedStyle)), {
      flatten: false,
    })
    let off
    const ctl = createDeferredComponent(element, {
      delayFrames: p.delayFrames,
      placeholder,
      render() {
        const content = render()
        off = listen(content, 'layoutchange', event => {
          if (detail(event).height > 0) {
            state.current.onLayoutChange?.(detail(event))
          }
        })
        return content
      },
    })
    return {
      element,
      destroy() {
        off?.()
        ctl.destroy()
      },
    }
  })
  return raw(deferred.element)
}
