// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/ScrollCoordinator/shared/base.css'
import { stories } from '../../../../apps/examples/ScrollCoordinator/shared/data.ts'
import { createButton } from '../../button/index.js'
import { createList } from '../../list/index.js'
import {
  append,
  attributes,
  setText,
  styled,
  text,
  view,
} from '../../shared/elements.js'
import { example } from '../../shared/example.js'
import { createScrollCoordinator } from '../index.js'

example(root => {
  let enabled = true
  const status = text('sc-toolbar-status', '0px')
  const details = attributes(
    styled(
      view('sc-details', text('sc-detail-title', 'Latest stories')),
      'flex-direction:column',
    ),
    { flatten: false },
  )
  const list = createList({
    className: 'sc-list',
    // Match .sc-story's minimum height so native can request the first viewport together.
    estimatedItemSize: 80,
    data: Array.from({ length: 16 }, (_, i) => i),
    bounces: true,
    renderItem: i =>
      view(
        'sc-story',
        view(
          'sc-story-number',
          text('sc-number', String(i + 1).padStart(2, '0')),
        ),
        styled(
          view(
            'sc-story-copy',
            text('sc-story-title', stories[i % stories.length]),
          ),
          'flex-direction:column',
        ),
      ),
  })
  let position = '0px'
  function update() {
    setText(status, position + (enabled ? '' : ' · locked'))
  }
  const coordinator = createScrollCoordinator({
    className: 'sc-coordinator',
    toolbar: view(
      'sc-toolbar',
      text('sc-toolbar-title', 'The collection'),
      status,
    ),
    headers: styled(
      view(
        'sc-cover',
        styled(
          view('sc-hero', text('sc-hero-title', 'Field notes')),
          'flex-direction:column',
        ),
        details,
      ),
      'flex-direction:column',
    ),
    slot: list.element,
    onOffsetChange({ sticky, offset }) {
      position = sticky ? 'Pinned' : Math.round(offset) + 'px'
      update()
    },
  })
  const lock = text('sc-control-label', 'Lock')
  function button(label, onClick) {
    return createButton({
      className: 'sc-control',
      content: text('sc-control-label', label),
      onClick,
    })
  }
  append(
    root,
    view('sc-masthead', text('sc-mode', 'Collapsible collection')),
    view(
      'sc-controls',
      button('Expand', () => coordinator.scrollToTop()),
      button('Collapse', () => coordinator.scrollToSticky()),
      button('Details', () => coordinator.scrollIntoView(details)),
      createButton({
        className: 'sc-control',
        content: lock,
        onClick() {
          enabled = !enabled
          setText(lock, enabled ? 'Lock' : 'Unlock')
          update()
          coordinator.setEnabled(enabled)
        },
      }),
    ),
    attributes(view('sc-frame', coordinator.element), { flatten: false }),
  )
  return {
    destroy() {
      coordinator.destroy()
      list.destroy()
    },
  }
})
