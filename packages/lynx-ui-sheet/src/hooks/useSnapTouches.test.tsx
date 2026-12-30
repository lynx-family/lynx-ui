// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  runOnBackground,
  runOnMainThread,
  useMainThreadRef,
} from '@lynx-js/react'

import type { MotionValue } from '@lynx-js/motion/mini'
import { fireEvent, render } from '@lynx-js/react/testing-library'
import { describe, expect, it, vi } from 'vitest'

import { useSnapTouches } from './useSnapTouches'
import type { SnapTouchOptions } from './useSnapTouches'

interface ReleaseTestProps {
  startPosition: number
  velocity: number
  options: Partial<SnapTouchOptions>
  onSnap: (index: number) => void
  onClose: () => void
  onReady: (initY: () => void) => void
}

function SheetTouchHarness({
  startPosition,
  velocity,
  options,
  onSnap,
  onClose,
  onReady,
}: ReleaseTestProps) {
  const offsets = options.snapOffsets ?? [400, 640]
  const validOffsets = offsets.filter(value => value !== -1)
  const yRef = useMainThreadRef<MotionValue<number>>(
    null as unknown as MotionValue<number>,
  )
  const sheetSizeMTRef = useMainThreadRef<number>(640)

  const initY = () => {
    'main thread'
    let offset = startPosition
    yRef.current = {
      get: () => offset,
      getVelocity: () => velocity,
      set: (value: number) => {
        offset = value
      },
    } as unknown as MotionValue<number>
  }
  onReady(initY)

  const getResolvedSnapOffsets = () => {
    'main thread'
    return offsets
  }
  const onDragStartMT = () => {
    'main thread'
  }
  const onDragEndSnapMT = (index: number) => {
    'main thread'
    runOnBackground(onSnap)(index)
  }
  const onDragEndCloseMT = () => {
    'main thread'
    runOnBackground(onClose)()
  }

  const handlers = useSnapTouches({
    yRef,
    viewportSize: 800,
    sheetSizeMTRef,
    snapOffsets: offsets,
    snapPointValues: offsets,
    minOffset: Math.min(...validOffsets),
    maxOffset: Math.max(...validOffsets),
    getResolvedSnapOffsets,
    getResolvedSnapPointValues: getResolvedSnapOffsets,
    onDragStartMT,
    onDragEndSnapMT,
    onDragEndCloseMT,
    ...options,
  })

  return (
    <view
      id='sheet'
      main-thread:bindtouchstart={handlers.handleTouchStartMT}
      main-thread:bindtouchmove={handlers.handleTouchMoveMT}
      main-thread:bindtouchend={handlers.handleTouchEndMT}
      main-thread:bindtouchcancel={handlers.handleTouchCancelMT}
    />
  )
}

async function releaseSheet(
  velocity: number,
  options: Partial<SnapTouchOptions> = {},
  endEvent: 'touchend' | 'touchcancel' = 'touchend',
  startPosition = 100,
) {
  const onDragEndSnapMT = vi.fn()
  const onDragEndCloseMT = vi.fn()
  let initY: (() => void) | undefined

  const { container } = render(
    <SheetTouchHarness
      startPosition={startPosition}
      velocity={velocity}
      options={options}
      onSnap={onDragEndSnapMT}
      onClose={onDragEndCloseMT}
      onReady={fn => {
        initY = fn
      }}
    />,
  )
  await runOnMainThread(initY!)()

  const sheet = container.querySelector('#sheet')!
  const horizontal = options.side === 'left' || options.side === 'right'
  const end = horizontal ? { x: 10, y: 0 } : { x: 0, y: 10 }

  fireEvent.touchstart(sheet, { detail: { x: 0, y: 0 } })
  fireEvent.touchmove(sheet, { detail: end })
  fireEvent[endEvent](sheet, { detail: end })

  return { onDragEndSnapMT, onDragEndCloseMT }
}

describe('sheet release velocity', () => {
  it.each(['bottom', 'top', 'left', 'right'] as const)(
    'recovers a %s sheet from the dismiss zone on an opening fling',
    async side => {
      const result = await releaseSheet(200, { side })
      expect(result.onDragEndCloseMT).not.toHaveBeenCalled()
      expect(result.onDragEndSnapMT).toHaveBeenCalledWith(0)
    },
  )

  it('returns to a snap point when the system cancels a downward drag', async () => {
    const result = await releaseSheet(-1600, {}, 'touchcancel')
    expect(result.onDragEndCloseMT).not.toHaveBeenCalled()
    expect(result.onDragEndSnapMT).toHaveBeenCalledWith(0)
  })

  it.each([
    { offsets: [0, 400, 640], expectedIndex: 1 },
    { offsets: [640, -1, 0, 400], expectedIndex: 3 },
    { offsets: [0], expectedIndex: 0 },
  ])(
    'cancels to the nearest available open snap in $offsets',
    async ({ offsets, expectedIndex }) => {
      const result = await releaseSheet(
        -1600,
        { snapOffsets: offsets },
        'touchcancel',
      )
      expect(result.onDragEndCloseMT).not.toHaveBeenCalled()
      expect(result.onDragEndSnapMT).toHaveBeenCalledWith(expectedIndex)
    },
  )

  it('cancels to a higher open snap when it is closer', async () => {
    const result = await releaseSheet(
      -1600,
      { snapOffsets: [0, 400, 640] },
      'touchcancel',
      600,
    )
    expect(result.onDragEndCloseMT).not.toHaveBeenCalled()
    expect(result.onDragEndSnapMT).toHaveBeenCalledWith(2)
  })

  it('uses opening momentum to reach a higher snap point', async () => {
    const result = await releaseSheet(1600)
    expect(result.onDragEndCloseMT).not.toHaveBeenCalled()
    expect(result.onDragEndSnapMT).toHaveBeenCalledWith(1)
  })

  it.each([
    { offsets: [0, 400, 640], expectedIndex: 1 },
    { offsets: [640, 0, 400], expectedIndex: 2 },
    { offsets: [400, 640, 0], expectedIndex: 0 },
    { offsets: [0, -1, 400, 640], expectedIndex: 2 },
  ])(
    'recovers to the original open snap index with offsets $offsets',
    async ({ offsets, expectedIndex }) => {
      const result = await releaseSheet(200, { snapOffsets: offsets })
      expect(result.onDragEndCloseMT).not.toHaveBeenCalled()
      expect(result.onDragEndSnapMT).toHaveBeenCalledWith(expectedIndex)
    },
  )

  it('preserves a higher snap index after excluding a configured zero', async () => {
    const result = await releaseSheet(1600, { snapOffsets: [0, 400, 640] })
    expect(result.onDragEndCloseMT).not.toHaveBeenCalled()
    expect(result.onDragEndSnapMT).toHaveBeenCalledWith(2)
  })

  it('still dismisses a closing fling with a configured zero snap point', async () => {
    const result = await releaseSheet(-200, { snapOffsets: [0, 400, 640] })
    expect(result.onDragEndCloseMT).toHaveBeenCalledOnce()
    expect(result.onDragEndSnapMT).not.toHaveBeenCalled()
  })

  it.each([0, 199, -200, -1600])(
    'still dismisses a low sheet at release velocity %s',
    async velocity => {
      const result = await releaseSheet(velocity)
      expect(result.onDragEndCloseMT).toHaveBeenCalledOnce()
      expect(result.onDragEndSnapMT).not.toHaveBeenCalled()
    },
  )

  it('preserves distance-based dismissal when fling is disabled', async () => {
    const result = await releaseSheet(1600, { flingEnabled: false })
    expect(result.onDragEndCloseMT).toHaveBeenCalledOnce()
    expect(result.onDragEndSnapMT).not.toHaveBeenCalled()
  })

  it('never dismisses when drag-to-close is disabled', async () => {
    const result = await releaseSheet(-1600, { enableDragToClose: false })
    expect(result.onDragEndCloseMT).not.toHaveBeenCalled()
    expect(result.onDragEndSnapMT).toHaveBeenCalledWith(0)
  })
})

interface RawDragHarnessProps {
  initial?: number
  overrides?: Partial<SnapTouchOptions>
  jumpOnDragStart?: number
  onDragStart: () => void
  onDragRebase: () => void
  onDragEndSnap: (index: number) => void
  onReady: (controls: {
    init: () => void
    getPosition: () => number
    setPosition: (value: number) => void
  }) => void
}

function RawDragHarness({
  initial = 900,
  overrides = {},
  jumpOnDragStart,
  onDragStart,
  onDragRebase,
  onDragEndSnap,
  onReady,
}: RawDragHarnessProps) {
  const yRef = useMainThreadRef<MotionValue<number>>(
    null as unknown as MotionValue<number>,
  )
  const sheetSizeMTRef = useMainThreadRef<number>(900)
  const positionMTRef = useMainThreadRef<number>(initial)

  const init = () => {
    'main thread'
    positionMTRef.current = initial
    yRef.current = {
      get: () => positionMTRef.current,
      set: (value: number) => {
        positionMTRef.current = value
      },
      getVelocity: () => 0,
    } as unknown as MotionValue<number>
  }

  const getPosition = () => {
    'main thread'
    return positionMTRef.current
  }

  const setPosition = (value: number) => {
    'main thread'
    positionMTRef.current = value
  }

  onReady({ init, getPosition, setPosition })

  const getResolvedSnapOffsets = () => {
    'main thread'
    return [450, 900]
  }
  const onDragStartMT = () => {
    'main thread'
    if (jumpOnDragStart !== undefined) {
      positionMTRef.current = jumpOnDragStart
    }
    runOnBackground(onDragStart)()
  }
  const onDragRebaseMT = () => {
    'main thread'
    runOnBackground(onDragRebase)()
  }
  const onDragEndSnapMT = (index: number) => {
    'main thread'
    runOnBackground(onDragEndSnap)(index)
  }
  const onDragEndCloseMT = () => {
    'main thread'
  }

  const handlers = useSnapTouches({
    yRef,
    viewportSize: 1000,
    sheetSizeMTRef,
    snapOffsets: [450, 900],
    snapPointValues: [450, 900],
    minOffset: 450,
    maxOffset: 900,
    getResolvedSnapOffsets,
    getResolvedSnapPointValues: getResolvedSnapOffsets,
    onDragStartMT,
    onDragRebaseMT,
    onDragEndSnapMT,
    onDragEndCloseMT,
    ...overrides,
  })

  return (
    <view
      id='raw-sheet'
      main-thread:bindtouchstart={handlers.handleTouchStartMT}
      main-thread:bindtouchmove={handlers.handleTouchMoveMT}
      main-thread:bindtouchend={handlers.handleTouchEndMT}
    />
  )
}

async function setupRawDrag(
  initial = 900,
  overrides: Partial<SnapTouchOptions> = {},
  jumpOnDragStart?: number,
) {
  const onDragStart = vi.fn()
  const onDragRebase = vi.fn()
  const onDragEndSnap = vi.fn()
  let controls:
    | {
      init: () => void
      getPosition: () => number
      setPosition: (value: number) => void
    }
    | undefined

  const { container } = render(
    <RawDragHarness
      initial={initial}
      overrides={overrides}
      jumpOnDragStart={jumpOnDragStart}
      onDragStart={onDragStart}
      onDragRebase={onDragRebase}
      onDragEndSnap={onDragEndSnap}
      onReady={c => {
        controls = c
      }}
    />,
  )
  await runOnMainThread(controls!.init)()
  const sheet = container.querySelector('#raw-sheet')!
  return {
    sheet,
    onDragStart,
    onDragRebase,
    onDragEndSnap,
    getPosition: () => runOnMainThread(controls!.getPosition)(),
    setPosition: (value: number) =>
      runOnMainThread(controls!.setPosition)(value),
  }
}

describe('raw-touch Sheet resistance', () => {
  it.each([1, 2, 20, 200])(
    'preserves total displacement across %s updates',
    async count => {
      const { sheet, getPosition, onDragEndSnap } = await setupRawDrag()
      fireEvent.touchstart(sheet, { detail: { x: 0, y: 500 } })
      for (let i = 1; i <= count; i++) {
        fireEvent.touchmove(sheet, {
          detail: { x: 0, y: 500 - 200 * i / count },
        })
      }
      await expect(getPosition()).resolves.toBeCloseTo(944.4444444444)
      fireEvent.touchmove(sheet, { detail: { x: 0, y: 300 } })
      await expect(getPosition()).resolves.toBeCloseTo(944.4444444444)
      fireEvent.touchmove(sheet, { detail: { x: 0, y: 500 } })
      await expect(getPosition()).resolves.toBeCloseTo(900)
      expect(onDragEndSnap).not.toHaveBeenCalled()
      fireEvent.touchend(sheet, { detail: { x: 0, y: 500 } })
      expect(onDragEndSnap).toHaveBeenCalledWith(1)
    },
  )

  it('anchors on the stopped animation when movement is first recognized', async () => {
    const { sheet, getPosition } = await setupRawDrag(800, {}, 900)
    fireEvent.touchstart(sheet, { detail: { x: 0, y: 500 } })
    fireEvent.touchmove(sheet, { detail: { x: 0, y: 490 } })
    const pos = await getPosition()
    expect(pos).toBeGreaterThan(900)
    expect(pos).toBeLessThan(910)
  })

  it('rebases after an imperative position change during the touch without re-firing onDragStartMT', async () => {
    const { sheet, getPosition, setPosition, onDragStart, onDragRebase } =
      await setupRawDrag(800)
    fireEvent.touchstart(sheet, { detail: { x: 0, y: 500 } })
    fireEvent.touchmove(sheet, { detail: { x: 0, y: 480 } })
    await expect(getPosition()).resolves.toBe(820)
    await setPosition(600)
    fireEvent.touchmove(sheet, { detail: { x: 0, y: 470 } })
    await expect(getPosition()).resolves.toBe(610)
    expect(onDragStart).toHaveBeenCalledTimes(1)
    expect(onDragRebase).toHaveBeenCalledTimes(1)
  })

  it.each(
    [
      { side: 'bottom', enableRTL: false, horizontal: false, sign: -1 },
      { side: 'top', enableRTL: false, horizontal: false, sign: 1 },
      { side: 'left', enableRTL: false, horizontal: true, sign: 1 },
      { side: 'right', enableRTL: false, horizontal: true, sign: -1 },
      { side: 'start', enableRTL: false, horizontal: true, sign: 1 },
      { side: 'start', enableRTL: true, horizontal: true, sign: -1 },
      { side: 'end', enableRTL: false, horizontal: true, sign: -1 },
      { side: 'end', enableRTL: true, horizontal: true, sign: 1 },
    ] as const,
  )(
    'normalizes $side over-drag with RTL=$enableRTL',
    async ({ side, enableRTL, horizontal, sign }) => {
      const { sheet, getPosition } = await setupRawDrag(900, {
        side,
        enableRTL,
        rubberBand: true,
      })
      const point = (distance: number) =>
        horizontal
          ? { x: distance * sign, y: 0 }
          : { x: 0, y: distance * sign }
      fireEvent.touchstart(sheet, { detail: point(0) })
      for (let i = 1; i <= 200; i++) {
        fireEvent.touchmove(sheet, { detail: point(i) })
      }
      await expect(getPosition()).resolves.toBeCloseTo(944.4444444444)
      fireEvent.touchmove(sheet, { detail: point(0) })
      await expect(getPosition()).resolves.toBeCloseTo(900)
    },
  )
})
