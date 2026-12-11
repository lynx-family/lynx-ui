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
  SheetNestedScrollContent,
  SheetPositioner,
  SheetRoot,
  SheetView,
  useSheetSurface,
} from '@lynx-js/lynx-ui'
import type { SheetRootRef, SheetSide } from '@lynx-js/lynx-ui'

import './index.css'

function App() {
  const sheetRef = useRef<SheetRootRef>(null)
  const [compact, setCompact] = useState(false)
  const [side, setSide] = useState<SheetSide>('bottom')
  const [nested, setNested] = useState(false)
  const [show, setShow] = useState(false)
  const [snapIndex, setSnapIndex] = useState(0)
  const [host, setHost] = useState({ width: 0, height: 0 })
  const left = 24
  const [controlsHeight, setControlsHeight] = useState(0)
  const top = controlsHeight + 8
  const availableWidth = Math.max(0, host.width - 2 * left)
  const width = Math.round(
    Math.min(compact ? 220 : 300, availableWidth * (compact ? 0.72 : 1)),
  )
  const height = Math.max(
    0,
    Math.min(
      compact ? 320 : 480,
      (host.height - top - 8) * (compact ? 0.73 : 1),
    ),
  )
  const hasPane = width > 0 && height > 0
  const snapValue = (side === 'top' || side === 'bottom' ? height : width)
    * (snapIndex === 0 ? 0.5 : 0.85)
  const sides: SheetSide[] = ['bottom', 'top', 'left', 'right', 'start', 'end']
  const surface = useSheetSurface({ frame: { insets: { bottom: 8 } } })

  return (
    <view
      className='demo-container lunaris-dark'
      bindlayoutchange={({ detail }) => {
        const width = Math.round(detail.width)
        const height = Math.round(detail.height)
        setHost(previous =>
          previous.width === width && previous.height === height
            ? previous
            : { width, height }
        )
      }}
    >
      <view
        className='controls'
        bindlayoutchange={({ detail }) =>
          setControlsHeight(Math.ceil(detail.height))}
      >
        <text className='size'>{`${width} × ${height}`}</text>
        <text className='caption'>
          {show && hasPane ? `Snap: ${Math.round(snapValue)} px` : 'Local pane'}
        </text>
        <view className='actions'>
          <Button
            className='action'
            disabled={!hasPane}
            onClick={() => {
              setSnapIndex(0)
              setShow(true)
            }}
          >
            <text className='action-label'>Open</text>
          </Button>
          <Button
            className='action'
            onClick={() => setCompact(value => !value)}
          >
            <text className='action-label'>Resize</text>
          </Button>
          <Button
            className='action'
            disabled={show}
            onClick={() =>
              setSide(value =>
                sides[(sides.indexOf(value) + 1) % sides.length]
              )}
          >
            <text className='action-label'>{side}</text>
          </Button>
          <Button
            className='action'
            disabled={show}
            onClick={() => setNested(value => !value)}
          >
            <text className='action-label'>{nested ? 'Scroll' : 'Touch'}</text>
          </Button>
        </view>
      </view>
      <view
        className='pane'
        user-interaction-enabled={false}
        style={{
          left: `${left}px`,
          top: `${top}px`,
          width: `${width}px`,
          height: `${height}px`,
        }}
      >
        <text className='pane-label'>Host pane</text>
      </view>

      {hasPane && (
        <SheetRoot
          ref={sheetRef}
          show={show}
          onShowChange={setShow}
          side={side}
          enableRTL={side === 'start' || side === 'end'}
          snapPoints={['50%', '85%']}
          onSnapChange={setSnapIndex}
        >
          <SheetView
            style={{ top: '0px', left: '0px', width: '100%', height: '100%' }}
          >
            <SheetPositioner
              width={width}
              height={height}
              insets={{ left, top }}
            >
              <SheetBackdrop className='backdrop' />
              {nested
                ? (
                  <SheetNestedScrollContent
                    className='surface'
                    surface={surface}
                    innerStyle={{ display: 'flex', flexDirection: 'column' }}
                  >
                    {({ scrollGesture }) => (
                      <>
                        <SheetHandle className='handle' />
                        <SheetBody
                          viewportInsets={{ top: 64, left: 32, right: 32 }}
                        >
                          <scroll-view
                            className='scroll'
                            scroll-orientation={side === 'top'
                                || side === 'bottom'
                              ? 'vertical'
                              : 'horizontal'}
                            main-thread:gesture={scrollGesture}
                            bounces={true}
                          >
                            {Array.from(
                              { length: 16 },
                              (_, index) => (
                                <view className='row' key={index}>
                                  <text className='row-label'>
                                    {`Item ${index + 1}`}
                                  </text>
                                </view>
                              ),
                            )}
                          </scroll-view>
                        </SheetBody>
                      </>
                    )}
                  </SheetNestedScrollContent>
                )
                : (
                  <SheetContent
                    className='surface'
                    surface={surface}
                  >
                    <SheetHandle className='handle' />
                    <view className='panel'>
                      <text className='panel-label'>Local snap points</text>
                      <Button
                        className='action'
                        onClick={() => sheetRef.current?.expand()}
                      >
                        <text className='action-label'>Expand to 85%</text>
                      </Button>
                      <Button
                        className='action'
                        onClick={() => setCompact(value => !value)}
                      >
                        <text className='action-label'>Resize pane</text>
                      </Button>
                      <Button className='action' onClick={() => setShow(false)}>
                        <text className='action-label'>Close</text>
                      </Button>
                    </view>
                  </SheetContent>
                )}
            </SheetPositioner>
          </SheetView>
        </SheetRoot>
      )}
    </view>
  )
}

root.render(<App />)
export default App
