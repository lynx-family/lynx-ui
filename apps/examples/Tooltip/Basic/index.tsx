// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { root, useState } from '@lynx-js/react'

import {
  Button,
  TooltipArrow,
  TooltipContent,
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
        <text className='title'>Profile visibility</text>
        <TooltipRoot show={show}>
          <TooltipTrigger className='tooltip-trigger'>
            <Button className='action' onClick={() => setShow(value => !value)}>
              <text className='action-label'>Who can see this?</text>
            </Button>
            <TooltipPositioner
              placement='bottom'
              placementOffset={8}
            >
              <TooltipContent className='tooltip-content'>
                <text className='tooltip-text'>Only you can see this.</text>
                <TooltipArrow size={{ width: 14, height: 7 }}>
                  <view className='tooltip-arrow' />
                </TooltipArrow>
              </TooltipContent>
            </TooltipPositioner>
          </TooltipTrigger>
        </TooltipRoot>
      </view>
    </view>
  )
}

root.render(<App />)

export default App
