// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { root, useState } from '@lynx-js/react'

import {
  Button,
  TooltipArrow,
  TooltipMotionContent,
  TooltipPositioner,
  TooltipRoot,
  TooltipTrigger,
} from '@lynx-js/lynx-ui'

import '../shared/base.css'

function App() {
  const [show, setShow] = useState(true)

  return (
    <view className='demo-container lunaris-dark luna-gradient-rose'>
      <view className='demo-canvas'>
        <text className='title'>Version history</text>
        <TooltipRoot show={show}>
          <TooltipTrigger className='tooltip-trigger'>
            <Button className='action' onClick={() => setShow(value => !value)}>
              <text className='action-label'>
                {show ? 'Hide hint' : 'Show hint'}
              </text>
            </Button>
            <TooltipPositioner
              placement='bottom'
              placementOffset={8}
            >
              <TooltipMotionContent
                className='tooltip-content'
                motion={{
                  initial: { opacity: 0, scale: 0.8 },
                  open: {
                    opacity: 1,
                    scale: 1,
                    transition: { type: 'spring', stiffness: 500, damping: 28 },
                  },
                  close: {
                    opacity: 0,
                    scale: 0.8,
                    transition: {
                      type: 'tween',
                      duration: 0.2,
                      ease: 'easeIn',
                    },
                  },
                }}
              >
                <text className='tooltip-text'>
                  Changes are saved for 30 days.
                </text>
                <TooltipArrow size={{ width: 14, height: 7 }}>
                  <view className='tooltip-arrow' />
                </TooltipArrow>
              </TooltipMotionContent>
            </TooltipPositioner>
          </TooltipTrigger>
        </TooltipRoot>
      </view>
    </view>
  )
}

root.render(<App />)

export default App
