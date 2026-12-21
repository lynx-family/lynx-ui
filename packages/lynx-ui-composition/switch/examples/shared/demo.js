// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { hitSlop } from '../../../../../apps/examples/Switch/shared/hitSlop.ts'
import { createSwitch } from '../../index.js'

export const cardClass =
  'flex flex-col gap-[24px] px-[48px] py-[64px] rounded-[16px] overflow-hidden text-content bg-canvas'
export function styledSwitch(options) {
  return createSwitch({
    className:
      'flex flex-row items-center w-[48px] h-[28px] rounded-full overflow-hidden ui-disabled:opacity-50',
    trackClass:
      'size-full transition-colors duration-150 ease-out bg-neutral-faint ui-checked:bg-primary ui-active:bg-primary-2 ui-checked:ui-active:bg-primary-2',
    thumbClass:
      'absolute size-[22px] rounded-full bg-primary-content shadow transition-all duration-150 ease-out transform-[translateX(3px)] ui-checked:transform-[translateX(23px)] ui-active:w-[33px] ui-checked:ui-active:transform-[translateX(12px)]',
    hitSlop,
    ...options,
  })
}
