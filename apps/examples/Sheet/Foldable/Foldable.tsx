// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  runOnMainThread,
  useEffect,
  useMainThreadRef,
  useRef,
  useState,
} from '@lynx-js/react'

import {
  Button,
  SheetBackdrop,
  SheetBody,
  SheetHandle,
  SheetNestedScrollContent,
  SheetPositioner,
  SheetRoot,
  SheetView,
  useSheetSurface,
} from '@lynx-js/lynx-ui'
import type {
  SheetPresenceState,
  SheetRootRef,
  SheetSurfaceFrame,
  SheetViewportInsets,
} from '@lynx-js/lynx-ui'
import {
  animate,
  useMotionValueRef,
  useMotionValueRefEvent,
} from '@lynx-js/motion/mini'
import type { MainThread } from '@lynx-js/types'

import { SurfaceRows } from '../shared/SurfaceRows.js'
import './index.css'

interface Size {
  width: number
  height: number
}

type RightInsetTarget = 'sheet' | 'content' | 'close'

const strategyLabels: Record<RightInsetTarget, string> = {
  sheet: 'Inset the sheet',
  content: 'Inset the content',
  close: 'Inset the close button',
}
const allStrategies: RightInsetTarget[] = ['sheet', 'content', 'close']

interface HostLayout {
  pane: Size & { left: number, top: number }
  safeArea: SheetViewportInsets
  wide: boolean
}

const snapPoints = ['60%', '100%']
const fullscreenIndex = 1
const maxCardWidth = 664
const cardGap = 16
const bottomGap = 8
const radius = 24

// A native host supplies these values from its current window layout.
function previewLayout(size: Size, wide: boolean): HostLayout {
  const width = wide ? size.width : Math.min(size.width * 0.8, 390)
  return {
    wide,
    pane: {
      width,
      height: size.height,
      left: (size.width - width) / 2,
      top: 0,
    },
    safeArea: wide
      ? { top: 24, right: Math.min(40, width / 4), bottom: 16 }
      : { top: 24, bottom: 16 },
  }
}

function ArticleSheet({ layout, onToggleLayout, strategy }: {
  layout: HostLayout
  onToggleLayout: () => void
  strategy?: RightInsetTarget
}) {
  const { pane, safeArea, wide } = layout
  const sheetRef = useRef<SheetRootRef>(null)
  const [show, setShow] = useState(false)
  const [rightInsetTarget, setRightInsetTarget] = useState<RightInsetTarget>(
    strategy ?? 'content',
  )
  const sheetRightInset = rightInsetTarget === 'sheet' ? safeArea.right ?? 0 : 0
  const closeRightInset = rightInsetTarget === 'close' ? safeArea.right ?? 0 : 0
  const paneWidth = pane.width - sheetRightInset
  const bodyInsets: SheetViewportInsets = {
    top: safeArea.top,
    bottom: safeArea.bottom,
    right: rightInsetTarget === 'content' ? safeArea.right : undefined,
  }
  const progress = useMotionValueRef(0)
  const target = useMainThreadRef(0)
  const presence = useMainThreadRef<SheetPresenceState>('exited')
  const closeSlotMTRef = useMainThreadRef<MainThread.Element | null>(null)
  const restingFrame: SheetSurfaceFrame = wide
    ? {
      maxWidth: maxCardWidth,
      insets: { left: cardGap, right: cardGap, bottom: bottomGap },
    }
    : {}
  const surface = useSheetSurface({
    frame: restingFrame,
    cornerRadius: wide ? radius : { topLeft: radius, topRight: radius },
  })
  const surfaceRef = surface.controllerRef

  function applyAppearance(value: number, animating: boolean) {
    'main thread'
    const controller = surfaceRef.current
    if (!controller) return
    const amount = Math.max(0, Math.min(1, value))
    if (!animating && amount === 0) {
      controller.setFrame(restingFrame)
    } else if (!animating && amount === 1) {
      controller.setFrame({})
    } else if (wide) {
      const { width } = controller.getViewportSize()
      const cardWidth = Math.min(maxCardWidth, Math.max(0, width - 2 * cardGap))
      controller.setFrame({
        width: cardWidth + (width - cardWidth) * amount,
        insets: { bottom: bottomGap * (1 - amount) },
      }, { animating })
    }
    const corner = radius * (1 - amount)
    controller.setCornerRadius(
      wide ? corner : { topLeft: corner, topRight: corner },
    )
  }

  useMotionValueRefEvent(progress, 'change', value => {
    'main thread'
    if (presence.current === 'entering' || presence.current === 'entered') {
      applyAppearance(value, progress.current.isAnimating())
    }
  })

  function onSnapStart(index: number, _height: number, animated: boolean) {
    'main thread'
    const next = index === fullscreenIndex ? 1 : 0
    target.current = next
    progress.current.stop()
    if (!animated) {
      progress.current.jump(next)
      applyAppearance(next, false)
      return
    }
    animate(progress.current, next, {
      type: 'spring',
      stiffness: 260,
      damping: 28,
      onComplete: () => {
        'main thread'
        applyAppearance(next, false)
      },
    })
  }

  function onPresenceChange(state: SheetPresenceState) {
    'main thread'
    presence.current = state
    if (state === 'entering') {
      progress.current.stop()
      target.current = 0
      progress.current.jump(0)
      applyAppearance(0, false)
    } else if (state === 'exiting') {
      progress.current.stop()
    }
  }

  function stopAppearance() {
    'main thread'
    progress.current.stop()
  }

  function attachCloseSlotMT(element: MainThread.Element | null) {
    'main thread'
    closeSlotMTRef.current = element
  }

  function onToolbarLayoutMT(event: MainThread.LayoutChangeEvent) {
    'main thread'
    const { width } = event.detail ?? event.params
    // The toolbar spans the panel in close-button-only mode.
    const rightGap = Math.max(0, (paneWidth - width) / 2)
    const extraRight = Math.max(0, closeRightInset - rightGap)
    closeSlotMTRef.current?.setStyleProperties({
      'margin-right': `${extraRight}px`,
    })
  }

  // Reapply the current snap's appearance when the host switches layouts.
  useEffect(() => {
    runOnMainThread(() => {
      'main thread'
      if (presence.current !== 'entering' && presence.current !== 'entered') {
        return
      }
      progress.current.stop()
      progress.current.jump(target.current)
      applyAppearance(target.current, false)
    })()
  }, [wide])

  useEffect(() => () => {
    runOnMainThread(stopAppearance)()
  }, [])

  function openArticle(target: RightInsetTarget) {
    setRightInsetTarget(target)
    setShow(true)
  }

  return (
    <>
      <view className='article-launcher'>
        <text className='surface-title'>Sample article</text>
        {!strategy && (
          <text className='surface-copy'>
            Choose what should avoid the right safe area when unfolded.
          </text>
        )}
        <view className='surface-controls'>
          {(strategy ? [strategy] : allStrategies).map(target => (
            <Button
              key={target}
              className='surface-action'
              onClick={() => openArticle(target)}
            >
              <text className='surface-action-text'>
                {strategyLabels[target]}
              </text>
            </Button>
          ))}
        </view>
      </view>
      <SheetRoot
        ref={sheetRef}
        show={show}
        onShowChange={setShow}
        snapPoints={snapPoints}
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
                      main-thread:bindlayoutchange={rightInsetTarget === 'close'
                        ? onToolbarLayoutMT
                        : undefined}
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

export function Foldable({ strategy }: { strategy?: RightInsetTarget }) {
  const [size, setSize] = useState<Size | null>(null)
  const [wide, setWide] = useState(false)
  return (
    <view
      className='demo-container article-stage lunaris-dark'
      bindlayoutchange={({ detail: { width, height } }) => {
        if (!(width > 0 && height > 0)) return
        setSize(previous =>
          previous?.width === width && previous.height === height
            ? previous
            : { width, height }
        )
      }}
    >
      {size && (
        <ArticleSheet
          layout={previewLayout(size, wide)}
          strategy={strategy}
          onToggleLayout={() => setWide(value => !value)}
        />
      )}
    </view>
  )
}
