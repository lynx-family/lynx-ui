// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { createContext } from '@lynx-js/react'

import type { PresenceAnimationDriver } from '@lynx-js/lynx-ui-presence'

import type { Placement } from './floating'
import type { MaxSizes } from './floating/floatingTypes'

export const PopoverMotionContext = createContext<{
  register: ((driver: PresenceAnimationDriver) => () => void) | null
  active: boolean
}>({ register: null, active: false })

export const PopoverPositionerContext = createContext<{
  placement: Placement
  transformOrigin: string
  maxContentSize?: MaxSizes
}>({ placement: 'top', transformOrigin: '50% 50%' })
