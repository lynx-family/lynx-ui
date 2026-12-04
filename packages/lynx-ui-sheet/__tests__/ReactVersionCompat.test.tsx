// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { runOnMainThread, useState } from '@lynx-js/react'

import { act, fireEvent, render } from '@lynx-js/react/testing-library'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  SheetBody,
  SheetContent,
  SheetNestedScrollContent,
  SheetPositioner,
  SheetRoot,
  SheetView,
  useSheetSurface,
} from '../src'

function fireLayoutChange(
  element: Element,
  rect: { left?: number, top?: number, width: number, height: number },
) {
  const detail = {
    left: rect.left ?? 0,
    top: rect.top ?? 0,
    width: rect.width,
    height: rect.height,
  }
  fireEvent.layoutchange(element, { detail, params: detail })
}

function installFakeAnimationFrames() {
  const env = (
    globalThis as unknown as {
      lynxTestingEnv?: {
        switchToMainThread: () => void
        switchToBackgroundThread: () => void
        mainThread?: { globalThis?: typeof globalThis }
      }
    }
  ).lynxTestingEnv
  const mainRaf = (cb: FrameRequestCallback) =>
    setTimeout(() => {
      const wasBackground = Boolean(
        (globalThis as unknown as { __JS__?: boolean }).__JS__,
      )
      if (wasBackground) env?.switchToMainThread()
      try {
        cb(Date.now())
      } finally {
        if (wasBackground) env?.switchToBackgroundThread()
      }
    }, 16) as unknown as number
  const cancelFrame = (id: number) => clearTimeout(id)
  globalThis.requestAnimationFrame = mainRaf
  globalThis.cancelAnimationFrame = cancelFrame
  if (env?.mainThread?.globalThis) {
    env.mainThread.globalThis.requestAnimationFrame = mainRaf
    env.mainThread.globalThis.cancelAnimationFrame = cancelFrame
  }
}

describe('Sheet ReactLynx runtime inline-style compatibility', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    installFakeAnimationFrames()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('keeps vertical fullscreen corners and full-bleed surface across unrelated re-renders', async () => {
    let applyFullscreenMT: (() => void) | undefined
    let triggerUnrelatedRerender!: () => void

    function Harness() {
      const [, setTick] = useState(0)
      triggerUnrelatedRerender = () => setTick(t => t + 1)
      const surface = useSheetSurface({
        cornerRadius: 26,
        frame: {
          insets: { left: 24, right: 24, bottom: 8 },
          maxWidth: 664,
        },
      })
      applyFullscreenMT = () => {
        'main thread'
        surface.controllerRef.current?.setFrame({ insets: { bottom: 0 } })
        surface.controllerRef.current?.setCornerRadius(0)
      }
      return (
        <SheetRoot
          show={true}
          screenWidth={1000}
          screenHeight={800}
          snapPoints={['100%']}
        >
          <SheetView>
            <SheetNestedScrollContent
              surface={surface}
              surfaceViewProps={{ id: 'painted-surface' }}
              innerViewProps={{ id: 'sheet-panel' }}
              style={{ backgroundColor: 'rgb(17, 17, 17)' }}
            >
              {() => (
                <SheetBody
                  viewportInsets={{ top: 59, bottom: 34, left: 44, right: 44 }}
                >
                  <view id='body-inner' />
                </SheetBody>
              )}
            </SheetNestedScrollContent>
          </SheetView>
        </SheetRoot>
      )
    }

    const { container } = render(<Harness />)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })

    const painted = container.querySelector('#painted-surface')!
    const panel = container.querySelector('#sheet-panel')!
    const bodyInner = container.querySelector('#body-inner')!
    const bodyPositioned = bodyInner.parentElement!.parentElement!
    const bodySlot = bodyPositioned.parentElement!.parentElement!
    fireLayoutChange(painted, { left: 0, top: 0, width: 664, height: 1200 })
    fireLayoutChange(panel, { left: 0, top: 0, width: 1000, height: 800 })
    fireLayoutChange(bodySlot, { left: 0, top: 0, width: 1000, height: 800 })

    await act(async () => {
      await runOnMainThread(applyFullscreenMT!)()
    })

    expect(painted.getAttribute('style')).toContain(
      'border-top-left-radius: 0px',
    )

    act(() => {
      triggerUnrelatedRerender()
    })

    expect(painted.getAttribute('style')).toContain(
      'border-top-left-radius: 0px',
    )
  })

  it('keeps floating dual-translate surface without clip-path across unrelated re-renders', async () => {
    let triggerUnrelatedRerender!: () => void

    function Harness() {
      const [, setTick] = useState(0)
      triggerUnrelatedRerender = () => setTick(t => t + 1)
      const surface = useSheetSurface({
        cornerRadius: 24,
        frame: {
          insets: { left: 16, right: 16, bottom: 16 },
        },
      })
      return (
        <SheetRoot
          show={true}
          screenWidth={400}
          screenHeight={800}
          snapPoints={[400]}
        >
          <SheetView>
            <SheetContent
              surface={surface}
              surfaceViewProps={{ id: 'floating-painted' }}
              style={{ backgroundColor: 'rgb(17, 17, 17)' }}
            >
              <text>Floating</text>
            </SheetContent>
          </SheetView>
        </SheetRoot>
      )
    }

    const { container } = render(<Harness />)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })

    const painted = container.querySelector('#floating-painted')!
    const movement = painted.parentElement!
    expect(painted.getAttribute('style')).not.toContain('clip-path')
    expect(painted.getAttribute('style')).toContain('translateY(800px)')
    expect(movement.getAttribute('style')).toContain('overflow: hidden')
    expect(movement.getAttribute('style')).toContain(
      'border-bottom-right-radius: 24px',
    )

    act(() => {
      triggerUnrelatedRerender()
    })

    expect(painted.getAttribute('style')).not.toContain('clip-path')
    expect(painted.getAttribute('style')).toContain('translateY(800px)')
    expect(movement.getAttribute('style')).toContain('overflow: hidden')
  })

  it('keeps horizontal drawer transform and vertical MoverView resize across re-renders', async () => {
    let triggerDrawerRerender!: () => void

    function DrawerHarness() {
      const [, setTick] = useState(0)
      triggerDrawerRerender = () => setTick(t => t + 1)
      return (
        <SheetRoot
          defaultShow={true}
          side='right'
          screenWidth={400}
          screenHeight={800}
          snapPoints={[280]}
        >
          <SheetView>
            <SheetContent
              style={{ backgroundColor: '#111111' }}
              surfaceViewProps={{ id: 'horizontal-drawer-surface' }}
            >
              <text>Drawer</text>
            </SheetContent>
          </SheetView>
        </SheetRoot>
      )
    }

    const drawerRender = render(<DrawerHarness />)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })
    const drawerSurface = drawerRender.container.querySelector(
      '#horizontal-drawer-surface',
    )!
    expect(drawerSurface.getAttribute('style')).toContain(
      'translate(-280px, 0px)',
    )

    act(() => {
      triggerDrawerRerender()
    })
    expect(drawerSurface.getAttribute('style')).toContain(
      'translate(-280px, 0px)',
    )
    drawerRender.unmount()

    function VerticalResizeHarness({ height }: { height: number }) {
      return (
        <SheetRoot
          defaultShow={true}
          screenWidth={300}
          screenHeight={height}
          snapPoints={[200]}
        >
          <SheetView>
            <SheetPositioner width={300} height={height}>
              <SheetContent
                surfaceViewProps={{ id: 'vertical-resize-painted' }}
              >
                <text>Local</text>
              </SheetContent>
            </SheetPositioner>
          </SheetView>
        </SheetRoot>
      )
    }

    const resizeRender = render(<VerticalResizeHarness height={480} />)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })
    const verticalMovement = resizeRender.container.querySelector(
      '#vertical-resize-painted',
    )!.parentElement!
    expect(verticalMovement.getAttribute('style')).toContain(
      'translate(0px, -200px)',
    )

    resizeRender.rerender(<VerticalResizeHarness height={360} />)
    await act(async () => {
      await Promise.resolve()
    })
    expect(verticalMovement.getAttribute('style')).toContain(
      'translate(0px, -200px)',
    )
  })

  it('grows a floating fit SheetBody instead of collapsing to 0px on child re-render', async () => {
    function FitDetailsHarness() {
      const [details, setDetails] = useState(false)
      const surface = useSheetSurface({
        cornerRadius: 24,
        frame: { insets: { left: 16, right: 16, bottom: 8 }, maxWidth: 480 },
      })
      return (
        <SheetRoot
          defaultShow={true}
          screenWidth={400}
          screenHeight={800}
          snapPoints={['fit', '100%']}
        >
          <SheetView>
            <SheetContent
              surface={surface}
              surfaceViewProps={{ id: 'fit-painted' }}
              innerViewProps={{ id: 'fit-panel' }}
            >
              <SheetBody viewportInsets={{ top: 64, right: 72 }}>
                <view id='fit-details-content' />
                <view
                  id='toggle-details'
                  bindtap={() => setDetails(prev => !prev)}
                >
                  <text>{details ? 'Less' : 'More'}</text>
                </view>
              </SheetBody>
            </SheetContent>
          </SheetView>
        </SheetRoot>
      )
    }

    const { container } = render(<FitDetailsHarness />)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })

    const panel = container.querySelector('#fit-panel')!
    const content = container.querySelector('#fit-details-content')!
    const innerBody = content.parentElement!
    const bodyMover = innerBody.parentElement!
    const bodyClip = bodyMover.parentElement!
    const bodySlot = bodyClip.parentElement!
    fireLayoutChange(panel, { left: 0, top: 0, width: 368, height: 20 })
    fireLayoutChange(bodySlot, { left: 0, top: 20, width: 368, height: 0 })
    fireLayoutChange(bodyMover, { left: 0, top: 0, width: 312, height: 200 })
    fireLayoutChange(bodySlot, { left: 0, top: 20, width: 368, height: 200 })
    fireLayoutChange(panel, { left: 0, top: 0, width: 368, height: 220 })

    expect(bodySlot.getAttribute('style')).toContain('height: 200px')
    expect(bodyMover.getAttribute('style')).toContain('right: 56px')

    // Child setState re-render must NOT reset slot back to height: 0px or mover back to right: 0px.
    act(() => {
      fireEvent.tap(container.querySelector('#toggle-details')!)
    })
    fireLayoutChange(bodyMover, { left: 0, top: 0, width: 312, height: 280 })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100)
    })

    expect(bodySlot.getAttribute('style')).toContain('height: 280px')
    expect(bodyMover.getAttribute('style')).toContain('right: 56px')
    expect(innerBody.getAttribute('style')).not.toContain('min-height: 0')

    // Simulate parent reporting positioner-space top (screenHeight) before slot outer updates.
    fireLayoutChange(panel, { left: 0, top: 800, width: 368, height: 300 })
    fireLayoutChange(bodyMover, { left: 0, top: 0, width: 312, height: 304 })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100)
    })

    const clipHeightMatch = /height:\s*(-?[\d.]+)px/.exec(
      bodyClip.getAttribute('style') ?? '',
    )
    expect(Number(clipHeightMatch?.[1] ?? '0')).toBeGreaterThan(0)
    expect(bodySlot.getAttribute('style')).toContain('height: 304px')
  })

  it('keeps cross-axis-only fit SheetBody in normal flex flow without collapsing Slot to 0px across inset transitions', async () => {
    function CrossAxisFitHarness() {
      const [mode, setMode] = useState<'cross' | 'both' | 'none'>('cross')
      const viewportInsets = mode === 'cross'
        ? { left: 24, right: 44 }
        : (mode === 'both' ? { top: 48, right: 44 } : undefined)
      return (
        <SheetRoot
          defaultShow={true}
          screenWidth={400}
          screenHeight={800}
          snapPoints={['fit', '100%']}
        >
          <SheetView>
            <SheetContent innerViewProps={{ id: 'cross-fit-panel' }}>
              <SheetBody viewportInsets={viewportInsets}>
                <view
                  id='cross-fit-cycle'
                  bindtap={() =>
                    setMode(prev =>
                      prev === 'cross'
                        ? 'both'
                        : (prev === 'both' ? 'none' : 'cross')
                    )}
                >
                  <text>{mode}</text>
                </view>
              </SheetBody>
            </SheetContent>
          </SheetView>
        </SheetRoot>
      )
    }

    const { container } = render(<CrossAxisFitHarness />)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })

    const panel = container.querySelector('#cross-fit-panel')!
    const cycleBtn = container.querySelector('#cross-fit-cycle')!
    const innerBody = cycleBtn.parentElement!
    const bodyMover = innerBody.parentElement!
    const bodyClip = bodyMover.parentElement!
    const bodySlot = bodyClip.parentElement!

    expect(bodySlot.getAttribute('style') ?? '').not.toContain('height: 0px')
    expect(bodyMover.getAttribute('style') ?? '').not.toContain(
      'position: absolute',
    )

    fireLayoutChange(panel, { left: 0, top: 0, width: 400, height: 220 })
    fireLayoutChange(bodySlot, { left: 0, top: 20, width: 400, height: 200 })

    expect(bodyMover.getAttribute('style')).toContain('padding-left: 24px')
    expect(bodyMover.getAttribute('style')).toContain('padding-right: 44px')

    // Switch to { top: 48, right: 44 } -> same child DOM node stays mounted; switches cleanly to intrinsic abs.
    act(() => {
      fireEvent.tap(cycleBtn)
    })
    fireLayoutChange(bodyMover, { left: 0, top: 0, width: 356, height: 220 })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100)
    })
    expect(container.querySelector('#cross-fit-cycle')).toBe(cycleBtn)
    expect(bodyMover.getAttribute('style')).toContain('right: 44px')
    expect(bodyMover.getAttribute('style') ?? '').not.toContain(
      'padding-right: 44px',
    )

    // Switch to undefined insets -> removes all active overrides while preserving child DOM identity.
    act(() => {
      fireEvent.tap(cycleBtn)
    })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100)
    })
    expect(container.querySelector('#cross-fit-cycle')).toBe(cycleBtn)
    expect(bodyMover.getAttribute('style') ?? '').not.toContain('right: 44px')
  })
})
