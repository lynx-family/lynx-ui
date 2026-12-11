// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { root, useMainThreadRef, useRef, useState } from '@lynx-js/react'

import {
  Button,
  SheetBackdrop,
  SheetBody,
  SheetHandle,
  SheetNestedScrollContent,
  SheetPositioner,
  SheetRoot,
  SheetView,
} from '@lynx-js/lynx-ui'
import type { SheetRootRef } from '@lynx-js/lynx-ui'
import type { MainThread } from '@lynx-js/types'

import {
  foldableSnapPoints,
  useFoldableAppearance,
  useFoldablePreviewLayout,
} from '../shared/foldable.js'
import { SurfaceRows } from '../shared/SurfaceRows.js'
import '../shared/foldable.css'

function App() {
  const { layout, updateSize, toggleLayout } = useFoldablePreviewLayout()
  return (
    <view
      className='demo-container article-stage lunaris-dark'
      bindlayoutchange={({ detail }) => updateSize(detail)}
    >
      {layout && <ArticleSheet layout={layout} onToggleLayout={toggleLayout} />}
    </view>
  )
}

function ArticleSheet({ layout, onToggleLayout }: {
  layout: NonNullable<ReturnType<typeof useFoldablePreviewLayout>['layout']>
  onToggleLayout: () => void
}) {
  const { pane, safeArea, wide } = layout
  const sheetRef = useRef<SheetRootRef>(null)
  const [show, setShow] = useState(false)
  const rightInset = safeArea.right ?? 0
  // Keep the right inset out of the panel and body geometry.
  const paneWidth = pane.width
  const bodyInsets = { top: safeArea.top, bottom: safeArea.bottom }
  const { surface, onSnapStart, onPresenceChange, stopAppearance } =
    useFoldableAppearance(wide)
  const closeSlotMTRef = useMainThreadRef<MainThread.Element | null>(null)

  function attachCloseSlotMT(element: MainThread.Element | null) {
    'main thread'
    closeSlotMTRef.current = element
  }

  function onToolbarLayoutMT(event: MainThread.LayoutChangeEvent) {
    'main thread'
    const { width } = event.detail ?? event.params
    // The toolbar spans the panel in close-button-only mode.
    const rightGap = Math.max(0, (paneWidth - width) / 2)
    const extraRight = Math.max(0, rightInset - rightGap)
    closeSlotMTRef.current?.setStyleProperties({
      'margin-right': `${extraRight}px`,
    })
  }

  return (
    <>
      <view className='article-launcher'>
        <text className='surface-title'>Sample article</text>
        <view className='surface-controls'>
          <Button className='surface-action' onClick={() => setShow(true)}>
            <text className='surface-action-text'>Inset the close button</text>
          </Button>
        </view>
      </view>
      <SheetRoot
        ref={sheetRef}
        show={show}
        onShowChange={setShow}
        snapPoints={foldableSnapPoints}
        main-thread:onSnapStart={onSnapStart}
        main-thread:onPresenceChange={onPresenceChange}
        main-thread:onDragStart={stopAppearance}
      >
        <SheetView className='sheet-viewport'>
          <SheetBackdrop className='sheet-overlay' />
          <SheetPositioner
            width={paneWidth}
            height={pane.height}
            insets={{ left: pane.left, top: pane.top }}
          >
            <SheetNestedScrollContent
              surface={surface}
              className='article-sheet'
              innerClassName='surface-layout'
            >
              {({ scrollGesture }) => (
                <>
                  <SheetHandle className='sheet-handle' />
                  <SheetBody
                    className='article-body'
                    viewportInsets={bodyInsets}
                  >
                    <view
                      className='article-toolbar'
                      main-thread:bindlayoutchange={onToolbarLayoutMT}
                    >
                      <view className='article-heading'>
                        <text className='article-title'>
                          {wide ? 'Unfolded' : 'Folded'} layout
                        </text>
                        <view main-thread:ref={attachCloseSlotMT}>
                          <Button
                            className='surface-action'
                            onClick={() => setShow(false)}
                          >
                            <text className='surface-action-text'>Close</text>
                          </Button>
                        </view>
                      </view>
                      <view className='surface-controls'>
                        <Button
                          className='surface-action'
                          onClick={onToggleLayout}
                        >
                          <text className='surface-action-text'>
                            {wide ? 'Fold' : 'Unfold'}
                          </text>
                        </Button>
                        <Button
                          className='surface-action'
                          onClick={() => sheetRef.current?.collapse()}
                        >
                          <text className='surface-action-text'>60%</text>
                        </Button>
                        <Button
                          className='surface-action'
                          onClick={() => sheetRef.current?.expand()}
                        >
                          <text className='surface-action-text'>
                            Fullscreen
                          </text>
                        </Button>
                      </view>
                    </view>
                    <scroll-view
                      className='surface-scroll'
                      scroll-orientation='vertical'
                      main-thread:gesture={scrollGesture}
                    >
                      <SurfaceRows />
                    </scroll-view>
                  </SheetBody>
                </>
              )}
            </SheetNestedScrollContent>
          </SheetPositioner>
          {safeArea.right !== undefined && (
            <view
              className='article-safe-area'
              style={{ width: `${safeArea.right}px` }}
              event-through={true}
            />
          )}
        </SheetView>
      </SheetRoot>
    </>
  )
}

root.render(<App />)
export default App
