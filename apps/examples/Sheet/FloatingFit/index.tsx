// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { root, useRef, useState } from '@lynx-js/react'

import {
  Button,
  SheetBackdrop,
  SheetBody,
  SheetContent,
  SheetHandle,
  SheetPositioner,
  SheetRoot,
  SheetView,
  useSheetSurface,
} from '@lynx-js/lynx-ui'
import type { SheetRootRef } from '@lynx-js/lynx-ui'

import { TriggerButton } from '../shared/index.js'
import './index.css'

function App() {
  const sheetRef = useRef<SheetRootRef>(null)
  const [details, setDetails] = useState(false)
  const surface = useSheetSurface({
    cornerRadius: 24,
    frame: {
      insets: { left: 16, right: 16, bottom: 8 },
      maxWidth: 480,
    },
  })
  return (
    <view className='demo-container surface-stage lunaris-dark'>
      <view className='surface-launcher'>
        <text className='surface-title'>Just enough room</text>
        <text className='surface-copy'>
          A floating panel that fits its text inside a simulated right safe
          area.
        </text>
        <TriggerButton
          text='Review delivery'
          onClick={() => sheetRef.current?.open()}
        />
      </view>
      <SheetRoot defaultShow ref={sheetRef} snapPoints={['fit', '100%']}>
        <SheetView className='sheet-viewport'>
          <SheetPositioner>
            <SheetBackdrop className='sheet-overlay' />
            <SheetContent
              surface={surface}
              className='sheet-content'
              innerClassName='surface-layout'
            >
              <SheetHandle className='sheet-handle' />
              <SheetBody
                className='surface-body'
                viewportInsets={{ top: 64, right: 72 }}
              >
                <text className='surface-title'>Delivery tomorrow</text>
                <text className='surface-copy'>
                  Your order will arrive between 9am and 6pm.
                </text>
                {details && (
                  <text className='surface-copy'>
                    We will send a notification when your delivery is nearby.
                    You can leave instructions for the courier before it
                    arrives.
                  </text>
                )}
                <view className='surface-controls'>
                  <Button
                    className='surface-action'
                    onClick={() => sheetRef.current?.expand()}
                  >
                    <text className='surface-action-text'>Expand</text>
                  </Button>
                  <Button
                    className='surface-action'
                    onClick={() => sheetRef.current?.collapse()}
                  >
                    <text className='surface-action-text'>Fit</text>
                  </Button>
                  <Button
                    className='surface-action'
                    onClick={() => setDetails(value => !value)}
                  >
                    <text className='surface-action-text'>
                      {details ? 'Less detail' : 'More detail'}
                    </text>
                  </Button>
                  <Button
                    className='surface-action'
                    onClick={() => sheetRef.current?.close()}
                  >
                    <text className='surface-action-text'>Done</text>
                  </Button>
                </view>
              </SheetBody>
            </SheetContent>
          </SheetPositioner>
        </SheetView>
      </SheetRoot>
    </view>
  )
}

root.render(<App />)
export default App
