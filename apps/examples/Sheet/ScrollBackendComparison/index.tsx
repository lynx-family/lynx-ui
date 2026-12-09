// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  root,
  runOnBackground,
  useMainThreadRef,
  useRef,
  useState,
} from '@lynx-js/react'

import {
  SheetHandle,
  SheetNestedScrollContent,
  SheetRoot,
  SheetView,
} from '@lynx-js/lynx-ui'
import type { SheetRootRef } from '@lynx-js/lynx-ui'
import type { MainThread, ScrollEvent } from '@lynx-js/types'

import { SnapButton } from '../shared/index.js'
import './index.css'

const stops = ['Closed', '25%', '75%'] as const
const rows = Array.from({ length: 20 }, (_, index) => index + 1)
const initialItemSnap = { factor: 0 }

type Backend = 'nested' | 'scroll'
interface SnapEvent {
  detail: { targetScrollTop: number }
}
type SnapPolicy = 'detents' | 'content' | 'expanded'

function Comparison({
  backend,
  width,
  height,
  onSwitch,
}: {
  backend: Backend
  width: number
  height: number
  onSwitch: () => void
}) {
  const compact = height * 0.25
  const expanded = height * 0.75
  const switchLabel = backend === 'nested'
    ? 'Current Sheet · switch'
    : 'Stock scroll-view · switch'
  const sheet = useRef<SheetRootRef>(null)
  const lastOpenIndex = useRef(0)
  const scroller = useMainThreadRef<MainThread.Element | null>(null)
  const header = useMainThreadRef<MainThread.Element | null>(null)
  const offset = useMainThreadRef(compact)
  const headerShift = useMainThreadRef(0)
  const snapPolicy = useMainThreadRef<SnapPolicy>('detents')
  const bodyStartedScrolled = useMainThreadRef(false)
  const [target, setTarget] = useState('—')
  const [settled, setSettled] = useState<string>(stops[1])
  const [rowOffset, setRowOffset] = useState(0)

  function selectStop(index: number) {
    if (backend === 'scroll') {
      lynx.createSelectorQuery().select('#stock-scroll').invoke({
        method: 'scrollTo',
        params: { index, smooth: true },
      }).exec()
      return
    }
    if (index === 0) sheet.current?.close()
    else if (index === 1) sheet.current?.collapse()
    else sheet.current?.expand()
  }

  function reportScrollEnd(position: number) {
    setRowOffset(Math.round(Math.max(0, position - expanded)))
    if (position >= expanded - 1) setSettled(stops[2])
    else if (Math.abs(position - compact) <= 1) setSettled(stops[1])
    else if (position <= 1) setSettled(stops[0])
    else setSettled(`${Math.round(position)} px`)
  }

  const body = rows.map(index => (
    <view key={index} className='row'>
      <text className='row-label'>{`Row ${index}`}</text>
    </view>
  ))

  const grip = <view className='grip' />
  const readout =
    `Last target ${target} · Settled ${settled} · Rows ${rowOffset} px`
  return (
    <>
      <view className='experiment-controls'>
        <SnapButton
          text={switchLabel}
          buttonProps={{
            'accessibility-element': true,
            'accessibility-label': switchLabel,
            'accessibility-traits': 'button',
          }}
          onClick={onSwitch}
        />
        <view className='stop-controls'>
          {stops.map((stop, index) => (
            <SnapButton
              key={stop}
              text={stop}
              buttonProps={{
                'accessibility-element': true,
                'accessibility-label': stop,
                'accessibility-traits': 'button',
              }}
              onClick={() => selectStop(index)}
            />
          ))}
        </view>
        <text
          className='readout'
          accessibility-element
          accessibility-label={readout}
        >
          {readout}
        </text>
      </view>
      {backend === 'nested'
        ? (
          <SheetRoot
            ref={sheet}
            defaultShow
            initialSnap={0}
            snapPoints={['25%', '75%']}
            screenWidth={width}
            screenHeight={height}
            onOpen={() => setSettled(stops[lastOpenIndex.current + 1])}
            onClose={() => {
              setRowOffset(0)
              setSettled(stops[0])
            }}
            onSnapChange={index => {
              lastOpenIndex.current = index
              setSettled(stops[index + 1])
            }}
            main-thread:onSnapStart={(index) => {
              'main thread'
              runOnBackground(setTarget)(index === 0 ? '25%' : '75%')
            }}
          >
            <SheetView
              className='comparison-viewport'
              nativeProps={{ 'event-through': true }}
            >
              <SheetNestedScrollContent className='panel'>
                {({ scrollGesture }) => (
                  <>
                    <SheetHandle className='handle'>{grip}</SheetHandle>
                    <scroll-view
                      className='nested-rows'
                      style={{ height: `${Math.max(0, expanded - 56)}px` }}
                      scroll-orientation='vertical'
                      bounces={false}
                      scroll-bar-enable={false}
                      main-thread:gesture={scrollGesture}
                      bindscrollend={event =>
                        setRowOffset(Math.round(event.detail.scrollTop))}
                    >
                      {body}
                    </scroll-view>
                  </>
                )}
              </SheetNestedScrollContent>
            </SheetView>
          </SheetRoot>
        )
        : (
          <scroll-view
            id='stock-scroll'
            className='stock-scroll'
            style={{ height: `${expanded}px` }}
            main-thread:ref={scroller}
            scroll-orientation='vertical'
            bounces={false}
            scroll-bar-enable={false}
            initial-scroll-to-index={1}
            item-snap={initialItemSnap}
            main-thread:bindsnap={(event: SnapEvent) => {
              'main thread'
              runOnBackground(setTarget)(
                `${Math.round(event.detail.targetScrollTop)} px`,
              )
            }}
            main-thread:bindscroll={(event: ScrollEvent) => {
              'main thread'
              const position = event.detail.scrollTop
              offset.current = position
              const rows = Math.max(0, position - expanded)
              if (header.current && headerShift.current !== rows) {
                header.current.setStyleProperty(
                  'transform',
                  `translateY(${rows}px)`,
                )
                headerShift.current = rows
              }

              // Keep native deceleration free while scrolling rows. A body drag
              // that began inside the list can return to the expanded stop.
              const policy = position > expanded + 1
                ? 'content'
                : (bodyStartedScrolled.current ? 'expanded' : 'detents')
              if (scroller.current && snapPolicy.current !== policy) {
                scroller.current.setAttribute(
                  'item-snap',
                  policy === 'content'
                    ? {}
                    : {
                      factor: 0,
                      offset: policy === 'expanded' ? expanded : 0,
                    },
                )
                snapPolicy.current = policy
              }
            }}
            bindscrollend={event => reportScrollEnd(event.detail.scrollTop)}
          >
            <view flatten={false} style={{ height: `${compact}px` }} />
            <view
              flatten={false}
              style={{ height: `${expanded - compact}px` }}
            />
            <view className='stock-panel panel' flatten={false}>
              <view
                className='stock-rows'
                flatten={false}
                main-thread:bindtouchstart={() => {
                  'main thread'
                  bodyStartedScrolled.current = offset.current > expanded + 1
                }}
              >
                {body}
              </view>
              <view
                className='stock-handle handle'
                flatten={false}
                main-thread:ref={header}
                main-thread:bindtouchstart={() => {
                  'main thread'
                  bodyStartedScrolled.current = false
                }}
              >
                {grip}
              </view>
            </view>
          </scroll-view>
        )}
    </>
  )
}

function App() {
  const [backend, setBackend] = useState<Backend>('nested')
  const [size, setSize] = useState({ width: 0, height: 0 })
  return (
    <view
      className='demo-container lunaris-dark'
      bindlayoutchange={event => {
        const { width, height } = event.detail
        if (width > 0 && height > 0) setSize({ width, height })
      }}
    >
      {size.height > 0 && (
        <Comparison
          key={`${backend}:${size.width}:${size.height}`}
          backend={backend}
          width={size.width}
          height={size.height}
          onSwitch={() =>
            setBackend(current => current === 'nested' ? 'scroll' : 'nested')}
        />
      )}
    </view>
  )
}

root.render(<App />)
export default App
