// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { act, fireEvent, render } from '@lynx-js/react/testing-library'
import { expect, it } from 'vitest'

import {
  TooltipContent,
  TooltipPositioner,
  TooltipRoot,
  TooltipTrigger,
} from '../src'

it.each(
  [
    ['top-start', undefined, '5px'],
    ['top-start', true, '-85px'],
    ['bottom-end', true, '-5px'],
  ] as const,
)('positions %s with enableRTL=%s', async (placement, enableRTL, left) => {
  lynxTestingEnv.reset()
  const frames: (() => void)[] = []
  Object.assign(lynx, {
    requestAnimationFrame: (callback: () => void) => frames.push(callback),
  })
  const { container } = render(
    <TooltipRoot show enableRTL={enableRTL}>
      <TooltipTrigger className='trigger'>
        <TooltipPositioner
          className='positioner'
          placement={placement}
          crossAxisOffset={5}
          popoverPositionerProps={{ id: 'overlay' }}
        >
          <TooltipContent>
            <text>Hint</text>
          </TooltipContent>
        </TooltipPositioner>
      </TooltipTrigger>
    </TooltipRoot>,
  )
  const trigger = container.querySelector('.trigger')!
  const positioner = container.querySelector<HTMLElement>('.positioner')!
  act(() => {
    fireEvent.layoutchange(trigger, { detail: { width: 40, height: 40 } })
    fireEvent.layoutchange(positioner, { detail: { width: 120, height: 48 } })
  })
  for (let i = 0; i < 20; i++) {
    await act(async () => {
      frames.splice(0).forEach(callback => callback())
      await Promise.resolve()
    })
  }
  expect(container.querySelector<HTMLElement>('#overlay')!.style.left).toBe(
    left,
  )
  expect(positioner.style.direction).toBe('')
})
