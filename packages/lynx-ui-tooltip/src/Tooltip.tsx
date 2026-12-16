// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.
// Copyright 2025 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { useContext } from '@lynx-js/react'

import { getEventDetail } from '@lynx-js/lynx-ui-common'
import {
  PopoverRoot,
  PopoverContext as TooltipContext,
} from '@lynx-js/lynx-ui-popover'
import { presenceClassVariants } from '@lynx-js/lynx-ui-presence'
import type { LayoutChangeEvent } from '@lynx-js/types'

import type { TooltipRootProps, TooltipTriggerProps } from './types'

export const TooltipRoot = (props: TooltipRootProps) => {
  const { show = false, children, onClose, onOpen, enableRTL, debugLog } = props

  return (
    <PopoverRoot
      show={show}
      onClose={onClose}
      onOpen={onOpen}
      enableRTL={enableRTL}
      debugLog={debugLog}
    >
      {children}
    </PopoverRoot>
  )
}

export const TooltipTrigger = (props: TooltipTriggerProps) => {
  const { updateRects, state } = useContext(TooltipContext)
  const { style, children, className, transition } = props
  const presenceClassName = presenceClassVariants({
    state,
    enableDelay: true,
    className,
    transition,
  })

  const handleLayoutChange = (e: LayoutChangeEvent) => {
    const { width = 0, height = 0, left: x = 0, top: y = 0 } = getEventDetail(e)
    updateRects({
      type: 'updateReference',
      rect: { width, height, x, y },
    })
  }

  return (
    <view
      bindlayoutchange={handleLayoutChange}
      style={style}
      className={presenceClassName}
    >
      {children}
    </view>
  )
}
