// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

export { TooltipRoot, TooltipTrigger } from './Tooltip.js'

export {
  PopoverArrow as TooltipArrow,
  PopoverContent as TooltipContent,
  PopoverMotionContent as TooltipMotionContent,
  PopoverPositioner as TooltipPositioner,
} from '@lynx-js/lynx-ui-popover'

export type {
  TooltipArrowProps,
  TooltipContentProps,
  TooltipMotionContentProps,
  TooltipOverlayProps,
  TooltipPositionerProps,
  TooltipRootProps,
  TooltipTriggerProps,
  TooltipArrowUIVariants,
  TooltipContentUIVariants,
  TooltipMotionContentUIVariants,
  TooltipPositionerUIVariants,
  TooltipTriggerUIVariants,
} from './types/index.js'
