// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.
import { root, useRef } from '@lynx-js/react'

import {
  SheetBackdrop,
  SheetContent,
  SheetHandle,
  SheetRoot,
  SheetView,
} from '@lynx-js/lynx-ui'
import type { SheetRootRef } from '@lynx-js/lynx-ui'

import { SnapButton, TriggerButton } from '../shared/index.js'
import '../shared/base.css'

const points = ['25%', '75%']

function App() {
  const sheet = useRef<SheetRootRef>(null)
  return (
    <view className='demo-container lunaris-dark'>
      <TriggerButton text='Open Sheet' onClick={() => sheet.current?.open()} />
      <SheetRoot ref={sheet} snapPoints={points} defaultShow={true}>
        <SheetView className='sheet-viewport'>
          <SheetBackdrop className='sheet-overlay' clickToClose />
          <SheetContent
            iosUIKitMotion
            className='sheet-content'
            innerClassName='sheet-inner-content'
            surfaceViewProps={{ id: 'sheet-panel', flatten: false }}
          >
            <SheetHandle className='sheet-handle' />
            <view className='control-panel'>
              <text className='header-text'>Drag to resize</text>
              <view className='button-group'>
                <SnapButton
                  text='25%'
                  onClick={() => sheet.current?.collapse()}
                />
                <SnapButton
                  text='75%'
                  onClick={() => sheet.current?.expand()}
                />
                <SnapButton
                  text='Close'
                  onClick={() => sheet.current?.close()}
                />
              </view>
            </view>
          </SheetContent>
        </SheetView>
      </SheetRoot>
    </view>
  )
}

root.render(<App />)

export default App
