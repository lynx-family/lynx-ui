// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { styled, view } from '../elements.js'
import { nodes, sync, useMemo, useState } from './jsx.js'

// A mount reply may arrive outside a fixture render. Materialize the subtree
// in the next render so hooks and child controllers have the correct owner.
export function useMount(children, immediate = false) {
  const [ready, setReady] = useState(immediate)
  const slot = useMemo(() => ({
    element: styled(
      view(''),
      'width:100%;height:max-content;display:flex;flex-direction:column',
    ),
    children: [],
  }), [])
  if (ready) {
    const next = nodes(children, 'mounted')
    sync(slot.element, slot.children, next)
    slot.children = next
  }
  return () => {
    setReady(true)
    return slot.element
  }
}
