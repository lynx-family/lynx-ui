// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  runOnMainThread,
  useEffect,
  useMainThreadRef,
  useState,
} from '@lynx-js/react'

import { useSheetSurface } from '@lynx-js/lynx-ui'
import type {
  SheetPresenceState,
  SheetSurfaceFrame,
  SheetViewportInsets,
} from '@lynx-js/lynx-ui'
import {
  animate,
  useMotionValueRef,
  useMotionValueRefEvent,
} from '@lynx-js/motion/mini'

interface Size {
  width: number
  height: number
}

interface HostLayout {
  pane: Size & { left: number, top: number }
  safeArea: SheetViewportInsets
  wide: boolean
}

export const foldableSnapPoints = ['60%', '100%']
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

export function useFoldablePreviewLayout() {
  const [size, setSize] = useState<Size | null>(null)
  const [wide, setWide] = useState(false)

  function updateSize({ width, height }: Size) {
    if (!(width > 0 && height > 0)) return
    setSize(previous =>
      previous?.width === width && previous.height === height
        ? previous
        : { width, height }
    )
  }

  return {
    layout: size ? previewLayout(size, wide) : null,
    updateSize,
    toggleLayout: () => setWide(value => !value),
  }
}

export function useFoldableAppearance(wide: boolean) {
  const progress = useMotionValueRef(0)
  const target = useMainThreadRef(0)
  const presence = useMainThreadRef<SheetPresenceState>('exited')
  const pendingReopenReset = useMainThreadRef(false)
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
    pendingReopenReset.current = false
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

  function resetAppearance() {
    'main thread'
    pendingReopenReset.current = false
    target.current = 0
    progress.current.jump(0)
    applyAppearance(0, false)
  }

  function stopAppearance() {
    'main thread'
    pendingReopenReset.current = false
    progress.current.stop()
  }

  function onPresenceChange(state: SheetPresenceState) {
    'main thread'
    const previous = presence.current
    presence.current = state
    if (state === 'exiting' || state === 'exited') {
      stopAppearance()
      return
    }
    if (state !== 'entering') return
    progress.current.stop()

    if (previous === 'exiting' && typeof requestAnimationFrame === 'function') {
      // A drag that interrupts closing emits entering immediately before onDragStart.
      pendingReopenReset.current = true
      requestAnimationFrame(() => {
        'main thread'
        if (pendingReopenReset.current) resetAppearance()
      })
    } else {
      resetAppearance()
    }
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

  return { surface, onSnapStart, onPresenceChange, stopAppearance }
}
