// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { useEffect } from '@lynx-js/react'

import { lynxSDKVersionStringToNumber } from '@lynx-js/lynx-ui-common'

import type { SheetSide } from '../types'

const reportedFallbacks = new Set<string>()

function warnOnce(reason: string, remedy: string) {
  if (!__DEV__ || reportedFallbacks.has(reason)) return
  reportedFallbacks.add(reason)
  console.warn(
    `[lynx-ui Sheet] iosUIKitMotion was skipped because ${reason}. Standard Sheet motion is active. ${remedy}`,
  )
}

export function warnMissingSheetAnimate() {
  warnOnce(
    'the host does not expose element.animate()',
    'Use an iOS Lynx host that supports UIKit animation retargeting.',
  )
}

export function useSheetUIKitMotion(
  requested: boolean,
  side: SheetSide,
  hasSurface: boolean,
) {
  const requestedOnIOS = requested && SystemInfo.platform === 'iOS'
  // Older engines expose animate() but ignore the UIKit retargeting options.
  const supported = requestedOnIOS
    && lynxSDKVersionStringToNumber(
        SystemInfo.engineVersion ?? SystemInfo.lynxSdkVersion ?? '',
      ) >= lynxSDKVersionStringToNumber('4.6')
  const enabled = supported && side === 'bottom' && !hasSurface

  useEffect(() => {
    if (!__DEV__ || !requestedOnIOS || enabled) return
    if (!supported) {
      warnOnce(
        'UIKit motion requires Lynx 4.6 or later',
        'Use an iOS host with UIKit animation retargeting support.',
      )
      return
    }
    const conflicts = []
    if (side !== 'bottom') conflicts.push(`side="${side}"`)
    if (hasSurface) conflicts.push('a custom surface')
    warnOnce(
      `this Sheet uses ${conflicts.join(' and ')}`,
      'Use an attached bottom Sheet without a custom surface to enable UIKit motion.',
    )
  }, [requestedOnIOS, supported, enabled, side, hasSurface])

  return enabled
}
