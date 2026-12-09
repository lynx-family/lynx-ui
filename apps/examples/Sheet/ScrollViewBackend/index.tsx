// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { root, useRef, useState } from '@lynx-js/react'

import {
  SheetBackdrop,
  SheetHandle,
  SheetRoot,
  SheetScrollViewContent,
  SheetView,
} from '@lynx-js/lynx-ui'
import type { SheetRootRef } from '@lynx-js/lynx-ui'

import { SnapButton } from '../shared/index.js'
import './index.css'

const stops = ['25%', '75%'] as const
const rows = Array.from({ length: 20 }, (_, index) => index + 1)
const controls = ['Closed', ...stops]

function App() {
  const sheet = useRef<SheetRootRef>(null)
  const [height, setHeight] = useState(0)
  const [show, setShow] = useState(false)
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(false)
  const status = `Settled ${open ? stops[index] : 'Closed'}`

  return (
    <view
      className='demo-container lunaris-dark'
      bindlayoutchange={event => setHeight(event.detail.height)}
    >
      <view className='sheet-controls'>
        <view className='stop-controls'>
          {controls.map((label, control) => (
            <SnapButton
              key={label}
              text={label}
              buttonProps={{
                'accessibility-element': true,
                'accessibility-label': label,
                'accessibility-traits': 'button',
              }}
              onClick={() => {
                if (control === 0) sheet.current?.close()
                else sheet.current?.snapTo(control - 1)
              }}
            />
          ))}
        </view>
        <text
          className='readout'
          accessibility-element
          accessibility-label={status}
        >
          {status}
        </text>
      </view>

      {height > 0 && (
        <SheetRoot
          ref={sheet}
          show={show}
          screenHeight={height}
          snapPoints={[...stops]}
          onShowChange={setShow}
          onOpen={() => setOpen(true)}
          onClose={() => {
            setOpen(false)
            setIndex(0)
          }}
          onSnapChange={setIndex}
        >
          <SheetView className='sheet-viewport'>
            <SheetBackdrop className='backdrop' />
            <SheetScrollViewContent
              className='panel'
              header={
                <SheetHandle className='handle'>
                  <view className='grip' />
                </SheetHandle>
              }
            >
              {rows.map(row => (
                <view key={row} className='row'>
                  <text className='row-label'>{`Row ${row}`}</text>
                </view>
              ))}
            </SheetScrollViewContent>
          </SheetView>
        </SheetRoot>
      )}
    </view>
  )
}

root.render(<App />)
export default App
