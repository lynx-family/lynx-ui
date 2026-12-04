// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { cleanup, fireEvent, render } from '@lynx-js/react/testing-library'
import { describe, expect, it, vi } from 'vitest'

import { useSheetInPositioner, useSheetPositionerContext } from '../context'
import type { SheetPositionerDimensions } from '../context'
import { SheetBackdrop } from '../SheetBackdrop'
import { SheetContent } from '../SheetContent'
import { SheetRoot } from '../SheetRoot'
import type { SheetPositionerProps } from '../types'

import { SheetPositioner } from './index'

function parseStyleMap(element: Element): Record<string, string> {
  const raw = element.getAttribute('style') ?? ''
  const map: Record<string, string> = {}
  for (const part of raw.split(';')) {
    const colonIndex = part.indexOf(':')
    if (colonIndex === -1) continue
    const key = part.slice(0, colonIndex).trim()
    const value = part.slice(colonIndex + 1).trim()
    if (key) {
      map[key] = value
    }
  }
  return map
}

function fireLayoutChange(
  element: Element,
  rect: { width: number, height: number },
) {
  const detail = {
    left: 0,
    top: 0,
    width: rect.width,
    height: rect.height,
  }
  fireEvent.layoutchange(element, { detail, params: detail })
}

interface ProbeSnapshot {
  dimensions: SheetPositionerDimensions | null
  inPositioner: boolean
}

function PositionerProbe({
  onSnapshot,
}: {
  onSnapshot: (snapshot: ProbeSnapshot) => void
}) {
  const dimensions = useSheetPositionerContext()
  const inPositioner = useSheetInPositioner()
  onSnapshot({ dimensions, inPositioner })
  return <view id='positioner-child' />
}

function PositionerHarness({
  positionerProps,
  onSnapshot,
  enableRTL,
}: {
  positionerProps: SheetPositionerProps
  onSnapshot: (snapshot: ProbeSnapshot) => void
  enableRTL?: boolean
}) {
  const content = (
    <SheetPositioner {...positionerProps}>
      <PositionerProbe onSnapshot={onSnapshot} />
    </SheetPositioner>
  )
  if (enableRTL === undefined) {
    return content
  }
  return <SheetRoot enableRTL={enableRTL}>{content}</SheetRoot>
}

describe('SheetPositioner', () => {
  it('provides synchronous dimensions when explicit width and height are passed', () => {
    const onSizeChange = vi.fn()
    let latest: ProbeSnapshot = { dimensions: null, inPositioner: false }
    const capture = (snapshot: ProbeSnapshot) => {
      latest = snapshot
    }

    const { container, rerender } = render(
      <PositionerHarness
        positionerProps={{ width: 320, height: 640, onSizeChange }}
        onSnapshot={capture}
      />,
    )

    const positioner = container.querySelector('.lynx-ui-sheet__positioner')!
    expect(latest.dimensions).toEqual({ width: 320, height: 640 })
    expect(onSizeChange).toHaveBeenCalledTimes(1)
    expect(onSizeChange).toHaveBeenLastCalledWith({ width: 320, height: 640 })

    const styles = parseStyleMap(positioner)
    expect(styles).toMatchObject({
      width: '320px',
      height: '640px',
      'pointer-events': 'none',
    })
    expect(positioner.getAttribute('event-through')).toBe('true')

    // Explicit width + height does not attach layout auto-measurement.
    fireLayoutChange(positioner, { width: 999, height: 999 })
    expect(latest.dimensions).toEqual({ width: 320, height: 640 })
    expect(onSizeChange).toHaveBeenCalledTimes(1)

    // Deduplicates identical dimensions and re-fires on resize.
    rerender(
      <PositionerHarness
        positionerProps={{ width: 320, height: 640, onSizeChange }}
        onSnapshot={capture}
      />,
    )
    expect(onSizeChange).toHaveBeenCalledTimes(1)

    rerender(
      <PositionerHarness
        positionerProps={{ width: 360, height: 640, onSizeChange }}
        onSnapshot={capture}
      />,
    )
    expect(onSizeChange).toHaveBeenCalledTimes(2)
    expect(onSizeChange).toHaveBeenLastCalledWith({ width: 360, height: 640 })
  })

  it('auto-measures inset:0 bounds when width and height are omitted', () => {
    const onSizeChange = vi.fn()
    let latest: ProbeSnapshot = { dimensions: null, inPositioner: false }
    const capture = (snapshot: ProbeSnapshot) => {
      latest = snapshot
    }

    const { container } = render(
      <PositionerHarness
        positionerProps={{ onSizeChange }}
        onSnapshot={capture}
      />,
    )

    const positioner = container.querySelector('.lynx-ui-sheet__positioner')!
    expect(latest.dimensions).toBeNull()
    expect(onSizeChange).not.toHaveBeenCalled()
    expect(parseStyleMap(positioner)).toMatchObject({
      left: '0px',
      top: '0px',
      right: '0px',
      bottom: '0px',
    })

    fireLayoutChange(positioner, { width: 412, height: 892 })
    expect(latest.dimensions).toEqual({ width: 412, height: 892 })
    expect(onSizeChange).toHaveBeenCalledTimes(1)
    expect(onSizeChange).toHaveBeenLastCalledWith({ width: 412, height: 892 })

    // Repeats of identical bounds are deduplicated; resized bounds notify again.
    fireLayoutChange(positioner, { width: 412, height: 892 })
    expect(onSizeChange).toHaveBeenCalledTimes(1)

    fireLayoutChange(positioner, { width: 768, height: 1024 })
    expect(latest.dimensions).toEqual({ width: 768, height: 1024 })
    expect(onSizeChange).toHaveBeenCalledTimes(2)
    expect(onSizeChange).toHaveBeenLastCalledWith({
      width: 768,
      height: 1024,
    })
  })

  it('applies insets edges, seeds pre-measure context, and invalidates stale measurements on inset changes', () => {
    const onSizeChange = vi.fn()
    let latest: ProbeSnapshot = { dimensions: null, inPositioner: false }
    const capture = (snapshot: ProbeSnapshot) => {
      latest = snapshot
    }

    const { container, rerender } = render(
      <PositionerHarness
        positionerProps={{
          insets: { left: 40, right: 20, top: 10, bottom: 16 },
          onSizeChange,
        }}
        onSnapshot={capture}
      />,
    )

    const positioner = container.querySelector('.lynx-ui-sheet__positioner')!
    expect(latest.dimensions).toEqual({ insetX: 60, insetY: 26 })
    expect(onSizeChange).not.toHaveBeenCalled()
    expect(parseStyleMap(positioner)).toMatchObject({
      left: '40px',
      top: '10px',
      right: '20px',
      bottom: '16px',
    })

    fireLayoutChange(positioner, { width: 780, height: 900 })
    expect(latest.dimensions).toEqual({ width: 780, height: 900 })
    expect(onSizeChange).toHaveBeenCalledTimes(1)
    expect(onSizeChange).toHaveBeenLastCalledWith({ width: 780, height: 900 })

    // Updating insets invalidates stale measured dimensions on Frame 0.
    rerender(
      <PositionerHarness
        positionerProps={{
          insets: { left: 80, right: 20, top: 10, bottom: 16 },
          onSizeChange,
        }}
        onSnapshot={capture}
      />,
    )
    expect(latest.dimensions).toEqual({ insetX: 100, insetY: 26 })
  })

  it('resolves logical start/end insets against SheetRoot enableRTL with physical precedence', () => {
    let latest: ProbeSnapshot = { dimensions: null, inPositioner: false }
    const capture = (snapshot: ProbeSnapshot) => {
      latest = snapshot
    }

    const { container, rerender } = render(
      <PositionerHarness
        enableRTL={false}
        positionerProps={{ insets: { start: 240, end: 16, top: 56 } }}
        onSnapshot={capture}
      />,
    )

    const positioner = container.querySelector('.lynx-ui-sheet__positioner')!
    expect(latest.dimensions).toEqual({ insetX: 256, insetY: 56 })
    expect(parseStyleMap(positioner)).toMatchObject({
      left: '240px',
      right: '16px',
      top: '56px',
      bottom: '0px',
    })

    rerender(
      <PositionerHarness
        enableRTL={true}
        positionerProps={{ insets: { start: 240, end: 16, top: 56 } }}
        onSnapshot={capture}
      />,
    )
    expect(latest.dimensions).toEqual({ insetX: 256, insetY: 56 })
    expect(parseStyleMap(positioner)).toMatchObject({
      left: '16px',
      right: '240px',
      top: '56px',
      bottom: '0px',
    })

    rerender(
      <PositionerHarness
        enableRTL={true}
        positionerProps={{ insets: { start: 240, end: 16, left: 12 } }}
        onSnapshot={capture}
      />,
    )
    expect(latest.dimensions).toEqual({ insetX: 252 })
    expect(parseStyleMap(positioner)).toMatchObject({
      left: '12px',
      right: '240px',
    })
  })

  it('anchors fixed width/height sub-panes with insets without over-constraining opposite edges', () => {
    let latest: ProbeSnapshot = { dimensions: null, inPositioner: false }
    const capture = (snapshot: ProbeSnapshot) => {
      latest = snapshot
    }

    const { container } = render(
      <PositionerHarness
        enableRTL={false}
        positionerProps={{
          width: 300,
          height: 480,
          insets: { left: 24, top: 200 },
        }}
        onSnapshot={capture}
      />,
    )

    const positioner = container.querySelector('.lynx-ui-sheet__positioner')!
    const leftStyles = parseStyleMap(positioner)
    expect(latest.dimensions).toEqual({ width: 300, height: 480 })
    expect(leftStyles).toMatchObject({
      left: '24px',
      top: '200px',
      width: '300px',
      height: '480px',
    })
    expect(leftStyles.right).toBeUndefined()
    expect(leftStyles.bottom).toBeUndefined()

    cleanup()

    const { container: endBottomContainer } = render(
      <PositionerHarness
        enableRTL={false}
        positionerProps={{
          width: 320,
          height: 500,
          insets: { end: 24, bottom: 40 },
        }}
        onSnapshot={capture}
      />,
    )
    const endBottomPositioner = endBottomContainer.querySelector(
      '.lynx-ui-sheet__positioner',
    )!
    const endBottomStyles = parseStyleMap(endBottomPositioner)
    expect(endBottomStyles).toMatchObject({
      right: '24px',
      bottom: '40px',
      width: '320px',
      height: '500px',
    })
    expect(endBottomStyles.left).toBeUndefined()
    expect(endBottomStyles.top).toBeUndefined()
  })

  it('keeps style purely CSS without parsing edge offsets when insets and dimensions are omitted', () => {
    const onSizeChange = vi.fn()
    let latest: ProbeSnapshot = { dimensions: null, inPositioner: false }
    const capture = (snapshot: ProbeSnapshot) => {
      latest = snapshot
    }

    const { container } = render(
      <PositionerHarness
        positionerProps={{
          style: { left: '40px', right: 20, top: '10px', bottom: '10%' },
          onSizeChange,
        }}
        onSnapshot={capture}
      />,
    )

    const positioner = container.querySelector('.lynx-ui-sheet__positioner')!
    const styles = parseStyleMap(positioner)
    expect(latest.dimensions).toBeNull()
    expect(onSizeChange).not.toHaveBeenCalled()
    expect(styles).toMatchObject({
      left: '40px',
      top: '10px',
      bottom: '10%',
    })
    // `style.right: 20` overrides the default `right: 0` without being parsed into `insetX`.
    expect(styles.right).toBeUndefined()

    fireLayoutChange(positioner, { width: 780, height: 900 })
    expect(latest.dimensions).toEqual({ width: 780, height: 900 })
    expect(onSizeChange).toHaveBeenCalledTimes(1)
    expect(onSizeChange).toHaveBeenLastCalledWith({ width: 780, height: 900 })
  })

  it('throws when an explicit dimension is non-positive', () => {
    expect(() => render(<SheetPositioner width={0} height={400} />)).toThrow()
    expect(() => render(<SheetPositioner width={400} height={-10} />)).toThrow()
  })

  it('renders an inner catch target only when a sibling outer SheetBackdrop is registered', () => {
    const tapHandler = vi.fn()
    let latest: ProbeSnapshot = { dimensions: null, inPositioner: false }
    const capture = (snapshot: ProbeSnapshot) => {
      latest = snapshot
    }

    function OuterBackdropHarness({
      hasOuterBackdrop,
    }: {
      hasOuterBackdrop: boolean
    }) {
      return (
        <SheetRoot show={true} snapPoints={[300]}>
          {hasOuterBackdrop ? <SheetBackdrop onClick={tapHandler} /> : null}
          <SheetPositioner width={320} height={640}>
            <SheetContent />
            <PositionerProbe onSnapshot={capture} />
          </SheetPositioner>
        </SheetRoot>
      )
    }

    const { container, rerender } = render(
      <OuterBackdropHarness hasOuterBackdrop={false} />,
    )

    expect(
      container.querySelector('.lynx-ui-sheet__positioner-backdrop-target'),
    ).toBeNull()
    expect(latest.inPositioner).toBe(true)
    expect(container.querySelector('#positioner-child')).not.toBeNull()

    rerender(<OuterBackdropHarness hasOuterBackdrop={true} />)

    const catchTarget = container.querySelector(
      '.lynx-ui-sheet__positioner-backdrop-target',
    )!
    expect(catchTarget).not.toBeNull()
    expect(catchTarget.getAttribute('user-interaction-enabled')).toBe('true')
    expect(catchTarget.getAttribute('event-through')).toBe('false')
    fireEvent.tap(catchTarget)
    expect(tapHandler).toHaveBeenCalledTimes(1)
    expect(latest.inPositioner).toBe(true)
    expect(container.querySelector('#positioner-child')).not.toBeNull()
  })
})
