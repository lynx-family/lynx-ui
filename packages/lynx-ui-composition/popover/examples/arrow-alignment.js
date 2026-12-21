// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Popover/ArrowAlignment/index.css'
import { anchorSlot, openMenu } from './shared/demo.js'
import { createButton } from '../../button/index.js'
import { replaceChildren } from '../../examples/shared/demo.js'
import { append, flush, styled, text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  __SetClasses(root, 'demo-container luna-dark')
  const cases = ['rounded corner', 'narrow wrapper', 'matching wrapper']
  const sides = ['bottom', 'top', 'left', 'right']
  const sizes = ['32 × 11', '11 (legacy)', '32 (legacy)']
  const info = LynxRuntime.getSystemInfo()
  let mode = 0, side = 0, size = 0, pad = 0, radius = 8, direct = false
  let popover
  function draw() {
    popover?.destroy()
    const corner = mode === 0
    const position = corner ? 'bottom' : sides[side]
    const horizontal = position === 'left' || position === 'right'
    const placement = corner ? 'bottom-start' : position
    const padding = [radius, 0, 16, 27][pad]
    const button = (label, change, disabled = false) =>
      createButton({
        className: 'control',
        disabled,
        content: text('control-label', label),
        onClick() {
          change()
          draw()
        },
      })
    const slot = anchorSlot()
    const stage = view(corner ? 'stage stage-corner' : 'stage', slot)
    const dimensions = corner
      ? '216 × 80'
      : (horizontal
        ? '120 × 180'
        : '240 × 80')
    replaceChildren(
      root,
      text('title', 'Arrow alignment'),
      text('hint', 'Bubble: ' + dimensions + ' · Artwork: 32 × 11'),
      text('hint', info.platform + ' · Lynx ' + info.lynxSdkVersion),
      view(
        'controls',
        button('Case: ' + cases[mode], () => {
          mode = (mode + 1) % cases.length
        }),
        button(
          corner
            ? 'Padding: ' + (pad ? padding + 'px' : 'R (' + radius + 'px)')
            : 'Parent: ' + (direct ? 'bubble' : 'wrapper'),
          () => {
            if (corner) pad = (pad + 1) % 4
            else direct = !direct
          },
        ),
      ),
      view(
        'controls',
        button('Size: ' + sizes[size], () => {
          size = (size + 1) % sizes.length
        }),
        corner
          ? button('Radius: ' + radius + 'px', () => {
            radius = radius === 8 ? 16 : 8
          })
          : null,
      ),
      view(
        'controls',
        button('Placement: ' + placement, () => {
          side = (side + 1) % 4
        }, corner),
        button('Reopen', () => {}),
      ),
      stage,
      text(
        'hint',
        corner
          ? 'Use size 32 × 11 and padding R to clear the corner. Compare legacy sizes and padding 0.'
          : 'The arrow should point toward the white anchor. Compare a nested arrow with a direct child of the bubble.',
      ),
    )
    const marker = view(
      corner ? 'anchor-marker trigger-small' : 'anchor-marker',
    )
    __SetID(marker, 'anchor-marker')
    const wrapper = view(
      'inner-wrapper'
        + (mode === 1 ? (horizontal ? ' inner-short' : ' inner-narrow') : ''),
      text('bubble-label', 'Content'),
    )
    __SetID(wrapper, 'inner-wrapper')
    const bubble = view(
      'bubble'
        + (corner
          ? ' bubble-tooltip'
          : (horizontal ? ' bubble-horizontal' : '')),
      wrapper,
    )
    __SetID(bubble, 'bubble')
    if (corner) styled(bubble, 'border-radius:' + radius + 'px')
    const arrow = view('arrow-svg')
    __SetID(arrow, 'arrow-svg')
    const offset = corner ? padding + (size === 1 ? 5.5 : 16) + 'px' : '50%'
    const edge = {
      bottom: 'left:' + offset
        + ';bottom:100%;margin-left:-16px;transform:rotate(180deg)',
      top: 'left:50%;top:100%;margin-left:-16px',
      left:
        'left:100%;top:50%;margin-top:-5.5px;margin-left:-10.5px;transform:rotate(-90deg)',
      right:
        'right:100%;top:50%;margin-top:-5.5px;margin-right:-10.5px;transform:rotate(90deg)',
    }
    styled(
      arrow,
      'position:absolute;background-color:#69d8c9;clip-path:path("M0 0H32C24 0 21 11 16 11C11 11 8 0 0 0Z");'
        + edge[position],
    )
    append(!corner && !direct ? wrapper : bubble, arrow)
    popover = openMenu(slot, view('popover-positioner ui-open', bubble), {
      trigger: view(corner ? 'trigger trigger-small' : 'trigger', marker),
      position,
      alignment: corner ? 'start' : undefined,
      gap: 8 + (size === 2 ? 32 : 11),
      fixed: false,
    })
    flush()
  }
  draw()
  return { destroy: () => popover.destroy() }
})
