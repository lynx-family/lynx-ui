// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  runOnBackground,
  runOnMainThread,
  useMainThreadRef,
  useMemo,
} from '@lynx-js/react'

import { PanGesture, useGesture } from '@lynx-js/gesture-runtime'
import { cleanup, fireEvent, render } from '@lynx-js/react/testing-library'
import type { MainThread } from '@lynx-js/types'
import { describe, expect, it, vi } from 'vitest'

import { getInternalSheetSurface } from '../context'
import type {
  InternalSheetSurfaceHostMT,
  SheetSurfaceBodyHubMT,
} from '../context'
import { useSheetSurface } from '../hooks/useSheetSurface'
import type { SheetCornerRadius, SheetSurfaceFrame } from '../types'

import { SheetSurface } from './index'
import type { SheetSurfaceProps } from './index'

interface LynxDomElement extends Element {
  gesture?: {
    id: number
    type: number
  }
  eventMap?: Record<string, unknown>
}

interface SurfaceTestOverrides extends Partial<SheetSurfaceProps> {
  frame?: SheetSurfaceFrame
  cornerRadius?: SheetCornerRadius
  attachFloatingSurface?: boolean
  withTouchStartHandler?: boolean
}

interface SurfaceCallbacks {
  onMeasureContent: (hasElement: boolean) => void
  onSetSurfaceRef: (hasElement: boolean, styleKey?: string) => void
  onTouchStart: () => void
  onReady?: (controls: {
    hasSurfaceController: () => boolean
    markInlineStyles: () => void
  }) => void
}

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

function SurfaceHarness({
  overrides,
  callbacks,
}: {
  overrides: SurfaceTestOverrides
  callbacks: SurfaceCallbacks
}) {
  const {
    frame,
    cornerRadius,
    surface: explicitSurface,
    attachFloatingSurface = false,
    withTouchStartHandler = false,
    ...restOverrides
  } = overrides
  const resolvedSide = restOverrides.resolvedSide ?? 'bottom'
  const enableRTL = restOverrides.enableRTL ?? false
  const generatedSurface = useSheetSurface({ frame, cornerRadius })
  const hasSurfaceOptions = frame !== undefined || cornerRadius !== undefined
  const activeSurface = explicitSurface
    ?? (hasSurfaceOptions ? generatedSurface : undefined)
  const internalSurface = getInternalSheetSurface(activeSurface)
  const controllerRef = activeSurface?.controllerRef
  const attachHostMT = internalSurface?.attachHostMT
  const defaultGesture = useGesture(PanGesture)
  const sheetGesture = 'sheetGesture' in restOverrides
    ? restOverrides.sheetGesture
    : defaultGesture

  const hostMTRef = useMainThreadRef<InternalSheetSurfaceHostMT | null>(null)
  const movementElMTRef = useMainThreadRef<MainThread.Element | null>(null)
  const paintedElMTRef = useMainThreadRef<MainThread.Element | null>(null)
  const contentElMTRef = useMainThreadRef<MainThread.Element | null>(null)
  const hubMTRef = useMainThreadRef<SheetSurfaceBodyHubMT>({
    nextId: 0,
    subscribers: [],
    hasRange: false,
    rangeStart: 0,
    rangeSize: 0,
    surfaceLeft: 0,
    surfaceTop: 0,
    horizontalOverride: null,
    parentRect: {},
    settledBottom: 0,
  })

  const { onMeasureContent, onSetSurfaceRef, onTouchStart, onReady } = callbacks

  const hasSurfaceController = () => {
    'main thread'
    return Boolean(controllerRef?.current)
  }

  const markInlineStyles = () => {
    'main thread'
    movementElMTRef.current?.setStyleProperties({ opacity: '0.4' })
    paintedElMTRef.current?.setStyleProperties({ opacity: '0.4' })
    contentElMTRef.current?.setStyleProperties({ opacity: '0.4' })
  }

  onReady?.({ hasSurfaceController, markInlineStyles })

  const footerContext = useMemo(() => {
    function setFooterMTRef(_element: MainThread.Element | null) {
      'main thread'
    }
    function updateFooterHeightMT(_height: number) {
      'main thread'
    }
    return {
      resolvedSide,
      setFooterMTRef,
      updateFooterHeightMT,
    }
  }, [resolvedSide])

  const bodyContext = useMemo(
    () => ({
      resolvedSide,
      enableRTL,
      viewportWidth: restOverrides.screenWidth ?? 1000,
      viewportHeight: restOverrides.screenHeight ?? 800,
      maxSnapSize: restOverrides.maxSnapSize ?? 800,
      hasFitSnapPoint: false,
      initialBottomInset: 0,
      hubMTRef,
    }),
    [
      resolvedSide,
      enableRTL,
      restOverrides.screenWidth,
      restOverrides.screenHeight,
      restOverrides.maxSnapSize,
      hubMTRef,
    ],
  )

  const setSheetMTRef = useMemo(
    () => (element: MainThread.Element | null) => {
      'main thread'
      movementElMTRef.current = element
    },
    [movementElMTRef],
  )

  const measureSurfaceMT = useMemo(
    () => (_event: MainThread.LayoutChangeEvent) => {
      'main thread'
    },
    [],
  )

  const setSurfaceMTRef = useMemo(
    () => (element: MainThread.Element | null, renderedStyleKey?: string) => {
      'main thread'
      paintedElMTRef.current = element
      if (attachFloatingSurface && attachHostMT) {
        attachHostMT(hostMTRef, element)
      }
      if (element) {
        runOnBackground(onSetSurfaceRef)(true, renderedStyleKey)
      } else {
        runOnBackground(onSetSurfaceRef)(false)
      }
    },
    [
      attachFloatingSurface,
      attachHostMT,
      hostMTRef,
      onSetSurfaceRef,
      paintedElMTRef,
    ],
  )

  const setViewportMTRef = useMemo(
    () => (_element: MainThread.Element | null) => {
      'main thread'
    },
    [],
  )

  const setContentMTRef = useMemo(
    () => (element: MainThread.Element | null) => {
      'main thread'
      contentElMTRef.current = element
      runOnBackground(onMeasureContent)(element !== null)
    },
    [contentElMTRef, onMeasureContent],
  )

  const handleSheetLayoutChangeMT = useMemo(
    () => () => {
      'main thread'
    },
    [],
  )

  const dragHandlers = useMemo(() => {
    if (restOverrides.dragHandlers) {
      return restOverrides.dragHandlers
    }
    if (!withTouchStartHandler) {
      return {}
    }
    function handleTouchStartMT() {
      'main thread'
      runOnBackground(onTouchStart)()
    }
    return { handleTouchStartMT }
  }, [restOverrides.dragHandlers, withTouchStartHandler, onTouchStart])

  return (
    <SheetSurface
      resolvedSide={resolvedSide}
      enableRTL={enableRTL}
      snapPoints={[400, 800]}
      maxSnapSize={800}
      screenWidth={1000}
      dragHandlers={dragHandlers}
      sheetGesture={sheetGesture}
      footerContext={footerContext}
      bodyContext={bodyContext}
      setSheetMTRef={setSheetMTRef}
      measureSurfaceMT={measureSurfaceMT}
      setSurfaceMTRef={setSurfaceMTRef}
      setViewportMTRef={setViewportMTRef}
      setContentMTRef={setContentMTRef}
      handleSheetLayoutChangeMT={handleSheetLayoutChangeMT}
      surface={activeSurface}
      {...restOverrides}
    />
  )
}

function queryLayers(container: Element, resolvedSide = 'bottom') {
  const isHorizontal = resolvedSide === 'left' || resolvedSide === 'right'
  const movement = container.firstElementChild as LynxDomElement
  const painted = (
    isHorizontal ? movement : movement.firstElementChild
  ) as LynxDomElement
  const viewport = (
    isHorizontal ? movement : painted.firstElementChild
  ) as LynxDomElement
  const panel = (
    isHorizontal ? movement.firstElementChild : viewport.firstElementChild
  ) as LynxDomElement
  return { movement, painted, viewport, panel }
}

function renderSurface(overrides: SurfaceTestOverrides = {}) {
  cleanup()
  const measure = vi.fn()
  const onSetSurfaceRef = vi.fn()
  const onTouchStart = vi.fn()
  let controls:
    | {
      hasSurfaceController: () => boolean
      markInlineStyles: () => void
    }
    | undefined

  const callbacks: SurfaceCallbacks = {
    onMeasureContent: measure,
    onSetSurfaceRef,
    onTouchStart,
    onReady: next => {
      controls = next
    },
  }

  let currentOverrides = overrides
  const rendered = render(
    <SurfaceHarness overrides={currentOverrides} callbacks={callbacks} />,
  )

  const read = () => {
    const side = currentOverrides.resolvedSide ?? 'bottom'
    return queryLayers(rendered.container, side)
  }

  return {
    ...read(),
    measure,
    onSetSurfaceRef,
    onTouchStart,
    unmount: rendered.unmount,
    hasSurfaceController: () =>
      runOnMainThread(controls!.hasSurfaceController)(),
    markInlineStyles: () => runOnMainThread(controls!.markInlineStyles)(),
    rerender: (nextOverrides: SurfaceTestOverrides = {}) => {
      currentOverrides = { ...currentOverrides, ...nextOverrides }
      rendered.rerender(
        <SurfaceHarness overrides={currentOverrides} callbacks={callbacks} />,
      )
      return read()
    },
  }
}

describe('Sheet surface composition', () => {
  it('binds painted ref and moving container ref for 3-layer vertical surface without an outer clip wrapper', async () => {
    const attached = renderSurface()
    expect(parseStyleMap(attached.movement)).toMatchObject({
      width: '100%',
      overflow: 'visible',
      'pointer-events': 'none',
    })

    const floating = renderSurface({
      frame: { insets: { bottom: 8 } },
      cornerRadius: 24,
      attachFloatingSurface: true,
    })
    expect(floating.painted.getAttribute('surface')).toBeNull()
    expect(floating.onSetSurfaceRef).toHaveBeenCalledWith(
      true,
      expect.any(String),
    )
    await expect(floating.hasSurfaceController()).resolves.toBe(true)

    floating.unmount()
    expect(floating.onSetSurfaceRef).toHaveBeenLastCalledWith(false)
    await expect(floating.hasSurfaceController()).resolves.toBe(false)
  })

  it('keeps the Sheet measurement ref on the inner panel', () => {
    const { measure } = renderSurface()
    expect(measure).toHaveBeenCalledWith(true)
  })

  it('attaches dragging to the painted surface and lets the outer layer pass taps', () => {
    const { movement, painted, panel, onTouchStart } = renderSurface({
      innerStyle: { width: '300px', left: '20px' },
      withTouchStartHandler: true,
    })
    expect(parseStyleMap(movement)).toMatchObject({
      'pointer-events': 'none',
      overflow: 'visible',
      width: '100%',
    })
    expect(movement.gesture).toBeUndefined()
    expect(painted.gesture).toBeDefined()
    expect(painted.eventMap?.['bindEvent:touchstart']).toBeDefined()
    expect(movement.getAttribute('flatten')).toBe('false')
    expect(panel.gesture).toBeUndefined()
    expect(panel.eventMap?.['bindEvent:touchstart']).toBeUndefined()
    fireEvent.touchstart(painted, { detail: { x: 0, y: 0 } })
    expect(onTouchStart).toHaveBeenCalledTimes(1)
    expect(parseStyleMap(panel)).toMatchObject({
      width: '300px',
      left: '20px',
      height: '100%',
      'pointer-events': 'auto',
    })
  })

  it('forwards inner view properties without replacing Sheet-owned styles', () => {
    const { panel } = renderSurface({
      innerViewProps: { id: 'sheet-panel', style: { width: '1px' } },
      innerStyle: { width: '300px' },
    })
    expect(panel.id).toBe('sheet-panel')
    expect(parseStyleMap(panel).width).toBe('300px')
  })

  it('keeps handle-only dragging off the surface and inner panel', () => {
    const { painted, panel } = renderSurface({
      handleOnly: true,
      withTouchStartHandler: true,
    })
    expect(painted.gesture).toBeUndefined()
    expect(painted.eventMap?.['bindEvent:touchstart']).toBeUndefined()
    expect(panel.gesture).toBeUndefined()
    expect(panel.eventMap?.['bindEvent:touchstart']).toBeUndefined()
  })

  it('keeps vertical fit sheets draggable on empty surface space and horizontal sheets draggable on content', () => {
    const verticalFit = renderSurface({
      resolvedSide: 'bottom',
      snapPoints: ['fit', '100%'],
      withTouchStartHandler: true,
    })
    expect(verticalFit.painted.gesture).toBeDefined()
    expect(verticalFit.painted.eventMap?.['bindEvent:touchstart']).toBeDefined()
    expect(verticalFit.panel.gesture).toBeUndefined()

    const horizontal = renderSurface({
      resolvedSide: 'right',
      withTouchStartHandler: true,
    })
    expect(horizontal.movement.gesture).toBeUndefined()
    expect(horizontal.panel.gesture).toBeDefined()
    expect(horizontal.panel.eventMap?.['bindEvent:touchstart']).toBeDefined()
  })

  it('computes initial horizontal surface bounds on the moving container without leaking props', () => {
    const attached = renderSurface({ children: <scroll-view /> })
    const attachedPanelStyles = parseStyleMap(attached.panel)

    const floating = renderSurface({
      frame: { insets: { left: 88, right: 88, bottom: 8 } },
      screenWidth: 840,
      children: <scroll-view />,
    })
    const floatingMovementStyles = parseStyleMap(floating.movement)
    const floatingPaintedStyles = parseStyleMap(floating.painted)
    expect(floating.painted.getAttribute('surface')).toBeNull()
    expect(floatingMovementStyles.transform).toBe('translate(88px, 0px)')
    expect(floatingMovementStyles.left).toBe('0px')
    expect(floatingMovementStyles.width).toBe('664px')
    expect(floatingPaintedStyles.width).toBe('100%')
    expect(floatingPaintedStyles.transform).toBeUndefined()
    expect(floating.painted.gesture).toBeDefined()
    expect(floating.panel.gesture).toBeUndefined()
    expect(parseStyleMap(floating.panel)).toEqual(attachedPanelStyles)
    expect(parseStyleMap(floating.viewport).height).toBe('800px')

    const maxCard = renderSurface({
      frame: {
        insets: { left: 16, right: 16, bottom: 8 },
        maxWidth: 664,
      },
      screenWidth: 1000,
      children: <scroll-view />,
    })
    expect(parseStyleMap(maxCard.movement).transform).toBe(
      'translate(168px, 0px)',
    )
    expect(parseStyleMap(maxCard.movement).width).toBe('664px')

    const percentCard = renderSurface({
      frame: { width: '80%' },
      screenWidth: 500,
      children: <scroll-view />,
    })
    expect(parseStyleMap(percentCard.movement).transform).toBe(
      'translate(50px, 0px)',
    )
    expect(parseStyleMap(percentCard.movement).width).toBe('400px')

    const rtlAligned = renderSurface({
      frame: {
        insets: { left: 20, right: 40 },
        width: 500,
        align: 'start',
      },
      screenWidth: 1000,
      enableRTL: true,
      children: <scroll-view />,
    })
    expect(parseStyleMap(rtlAligned.movement).transform).toBe(
      'translate(460px, 0px)',
    )
    expect(parseStyleMap(rtlAligned.movement).width).toBe('500px')
  })

  it('seeds Frame-0 horizontal bounds and freezes JSX styles across rerenders', () => {
    const mounted = renderSurface({
      frame: { insets: { left: 60, right: 80, bottom: 8 } },
      screenWidth: 1000,
    })
    expect(parseStyleMap(mounted.movement).transform).toBe(
      'translate(60px, 0px)',
    )
    expect(parseStyleMap(mounted.movement).width).toBe('860px')

    const updated = mounted.rerender({
      frame: { insets: { left: 10, right: 10, bottom: 0 } },
      screenWidth: 1000,
    })
    expect(parseStyleMap(updated.movement).transform).toBe(
      'translate(60px, 0px)',
    )
    expect(parseStyleMap(updated.movement).width).toBe('860px')
  })

  it('seeds Frame-0 JSX corner radii including uniform bottom mirror without leaking surface props', () => {
    const { painted, panel } = renderSurface({ cornerRadius: 24 })
    expect(painted.getAttribute('surface')).toBeNull()
    expect(panel.getAttribute('surface')).toBeNull()
    const paintedStyles = parseStyleMap(painted)
    expect(paintedStyles['border-top-left-radius']).toBe('24px')
    expect(paintedStyles['border-top-right-radius']).toBe('24px')
    expect(paintedStyles['border-bottom-left-radius']).toBe('24px')
    expect(paintedStyles['border-bottom-right-radius']).toBe('24px')
  })

  it('seeds Frame-0 horizontal bounds with positioner pre-measure width', () => {
    const mounted = renderSurface({
      frame: { insets: { left: 16, right: 16, bottom: 8 }, maxWidth: '664px' },
      cornerRadius: 24,
      positioner: { insetX: 60, insetY: 0 },
      screenWidth: 840,
    })
    expect(parseStyleMap(mounted.movement).transform).toBe(
      'translate(88px, 0px)',
    )
    expect(parseStyleMap(mounted.movement).width).toBe('664px')
    expect(parseStyleMap(mounted.painted).width).toBe('100%')
    expect(parseStyleMap(mounted.painted).height).toBe('150vh')
    expect(parseStyleMap(mounted.movement).height).toBe('150vh')
  })

  it('disables host implicit-animation on the painted surface by default and applies fitMaxSize for fit-only sheets', () => {
    const verticalFit = renderSurface({
      resolvedSide: 'bottom',
      snapPoints: [{ fit: { max: 520 } }],
      maxSnapSize: 0,
      fitMaxSize: 520,
    })
    expect(verticalFit.painted.getAttribute('implicit-animation')).toBe('false')
    expect(parseStyleMap(verticalFit.panel)['max-height']).toBe('520px')

    const multiSnap = renderSurface({
      resolvedSide: 'bottom',
      snapPoints: [{ fit: { max: 520 } }, '100%'],
      maxSnapSize: 800,
      fitMaxSize: 520,
    })
    expect(parseStyleMap(multiSnap.panel)['max-height']).toBeUndefined()

    const horizontalFit = renderSurface({
      resolvedSide: 'right',
      snapPoints: [{ fit: { max: 420 } }],
      maxSnapSize: 0,
      fitMaxSize: 420,
    })
    expect(parseStyleMap(horizontalFit.panel)['max-width']).toBe('420px')

    const customImplicit = renderSurface({
      surfaceViewProps: { 'implicit-animation': true },
    })
    expect(customImplicit.painted.getAttribute('implicit-animation')).toBe(
      'true',
    )
  })

  it('memoizes SheetSurface style references across unchanged re-renders', async () => {
    const mounted = renderSurface({
      frame: { insets: { bottom: 8 }, maxWidth: 480 },
      cornerRadius: 24,
      style: { backgroundColor: '#111' },
      innerStyle: { gap: '8px' },
    })
    await mounted.markInlineStyles()
    expect(parseStyleMap(mounted.movement).opacity).toBe('0.4')
    expect(parseStyleMap(mounted.painted).opacity).toBe('0.4')
    expect(parseStyleMap(mounted.panel).opacity).toBe('0.4')

    const mainGlobal = (
      globalThis as unknown as {
        lynxTestingEnv: {
          mainThread: {
            globalThis: {
              __SetInlineStyles: (el: Element, styles: unknown) => void
            }
          }
        }
      }
    ).lynxTestingEnv.mainThread.globalThis
    const setInlineStylesSpy = vi.spyOn(mainGlobal, '__SetInlineStyles')

    const next = mounted.rerender({
      frame: { insets: { bottom: 8 }, maxWidth: 480 },
      cornerRadius: 24,
      style: { backgroundColor: '#111' },
      innerStyle: { gap: '8px' },
    })
    expect(setInlineStylesSpy).not.toHaveBeenCalled()
    expect(parseStyleMap(next.movement).opacity).toBe('0.4')
    expect(parseStyleMap(next.painted).opacity).toBe('0.4')
    expect(parseStyleMap(next.panel).opacity).toBe('0.4')
    setInlineStylesSpy.mockRestore()
  })
})
