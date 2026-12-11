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
import './index.css'

const examples = [
  { id: 'shift', label: 'Shift on', autoAdjust: 'shift' },
  { id: 'default', label: 'Shift off', autoAdjust: undefined },
] as const

function App() {
  const [selected, setSelected] = useState('shift')

  return (
    <view className='demo-container lunaris-dark luna-gradient-rose'>
      <view className='demo-canvas edge-canvas'>
        {examples.map(({ id, label, autoAdjust }) => (
          <TooltipRoot key={id} show={selected === id}>
            <TooltipTrigger className='tooltip-trigger'>
              <Button
                className='action'
                onClick={() =>
                  setSelected(id)}
              >
                <text className='action-label'>{label}</text>
              </Button>
              <TooltipPositioner
                placement='bottom'
                placementOffset={8}
                autoAdjust={autoAdjust}
              >
                <TooltipContent className='tooltip-content edge-tooltip'>
                  <text className='tooltip-text'>
                    Your file is available offline.
                  </text>
                  <TooltipArrow offset={10} size={{ width: 14, height: 7 }}>
                    <view className='tooltip-arrow' />
                  </TooltipArrow>
                </TooltipContent>
              </TooltipPositioner>
            </TooltipTrigger>
          </TooltipRoot>
        ))}
      </view>
    </view>
  )
}

root.render(<App />)

export default App
