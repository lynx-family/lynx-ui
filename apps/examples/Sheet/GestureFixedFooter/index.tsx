// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { root, useRef, useState } from '@lynx-js/react'

import {
  SheetBackdrop,
  SheetFooter,
  SheetHandle,
  SheetNestedScrollContent,
  SheetRoot,
  SheetView,
  useSheetScrollGesture,
} from '@lynx-js/lynx-ui'
import type { SheetRootRef } from '@lynx-js/lynx-ui'

import { ActionButton, SnapButton, TriggerButton } from '../shared/index.js'
import './index.css'

const paymentMethods = Array.from(
  { length: 12 },
  (_, index) => `Payment method ${index + 1}`,
)

function PaymentMethodList({ footerHeight }: { footerHeight: number }) {
  const gesture = useSheetScrollGesture()

  return (
    <scroll-view
      className='payment-methods'
      style={footerHeight > 0
        ? { marginBottom: `${footerHeight}px` }
        : undefined}
      scroll-orientation='vertical'
      bounces={true}
      event-through={false}
      main-thread:gesture={gesture}
    >
      {paymentMethods.map((method, index) => (
        <view className='payment-method' key={method}>
          <view className='payment-icon' />
          <view className='payment-copy'>
            <text className='payment-title'>{method}</text>
            <text className='payment-detail'>•••• {1000 + index}</text>
          </view>
        </view>
      ))}
    </scroll-view>
  )
}

function App() {
  const sheetRef = useRef<SheetRootRef>(null)
  const [footerHeight, setFooterHeight] = useState(0)

  return (
    <view className='demo-container lunaris-dark'>
      <text className='title-text'>Gesture Sheet + Fixed Footer</text>
      <text className='subtitle-text'>
        Fixed actions follow the sheet through snapping and dismissal.
      </text>
      <TriggerButton
        onClick={() => sheetRef.current?.open()}
        text='Choose a payment method'
      />

      <SheetRoot ref={sheetRef} snapPoints={['55%', '90%']} initialSnap={0}>
        <SheetView className='sheet-viewport'>
          <SheetBackdrop className='sheet-overlay' />
          <SheetNestedScrollContent
            className='sheet-content payment-sheet'
            innerClassName='payment-layout'
          >
            <SheetHandle className='sheet-handle payment-handle' />
            <view className='payment-heading'>
              <text className='payment-heading-title'>Payment methods</text>
              <text className='payment-heading-copy'>
                Only this middle region scrolls.
              </text>
            </view>
            <view className='gesture-controls payment-controls'>
              <SnapButton
                text='55%'
                onClick={() => sheetRef.current?.collapse()}
              />
              <SnapButton
                text='90%'
                onClick={() => sheetRef.current?.expand()}
              />
            </view>
            <PaymentMethodList footerHeight={footerHeight} />
            <SheetFooter
              className='fixed-actions'
              onHeightChange={setFooterHeight}
            >
              <ActionButton
                onClick={() => sheetRef.current?.close()}
                text='Continue'
              />
            </SheetFooter>
          </SheetNestedScrollContent>
        </SheetView>
      </SheetRoot>
    </view>
  )
}

root.render(<App />)
export default App
