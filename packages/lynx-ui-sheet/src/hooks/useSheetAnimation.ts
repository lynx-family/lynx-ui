// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { runOnMainThread, useEffect, useMainThreadRef } from '@lynx-js/react'
import type { MainThreadRef } from '@lynx-js/react'

import { animate, createMotionValue } from '@lynx-js/motion/mini'
import type { MotionValue } from '@lynx-js/motion/mini'
import type { MainThread } from '@lynx-js/types'

import {
  DRAG_DURATION_MS,
  getSheetTranslationFrames,
  retargetSheetDrag,
} from './sheetTranslation'
import type { SheetDragSegment } from './sheetTranslation'
import type { SheetTransition } from '../types'

interface SheetAnimation {
  value: number
  complete?: () => void
  config: SheetTransition
  interrupted: boolean
  startedAt: number
}

/**
 * Own cancellation and resumption of the panel's main-thread animation.
 * @param position Logical panel position shared with layout and callbacks.
 * @param defaultConfig Transition for snaps without an explicit override.
 * @param mover Attached bottom panel when UIKit motion is enabled.
 */
export function useSheetAnimation(
  position: MainThreadRef<MotionValue<number>>,
  defaultConfig: SheetTransition,
  mover?: MainThreadRef<MainThread.Element | null>,
) {
  const animationMTRef = useMainThreadRef<SheetAnimation | null>(null)

  const nativeHandle = useMainThreadRef<
    ReturnType<MainThread.Element['animate']> | null
  >(null)
  const nativeTransform = useMainThreadRef<
    { startedAt: number, confirmed: boolean, dragging: boolean } | null
  >(null)
  const dragSegment = useMainThreadRef<SheetDragSegment | null>(null)

  function cancelNativeMT() {
    'main thread'
    const active = nativeTransform.current
    const handle = nativeHandle.current
    if (active?.dragging) dragSegment.current = null
    nativeTransform.current = null
    nativeHandle.current = null
    if (active && mover?.current && position.current) {
      // Commit the logical position before removing a retained UIKit fill.
      mover.current.setStyleProperties({
        transform: `translate(0px, ${-position.current.get()}px)`,
      })
    }
    handle?.cancel()
  }

  function handleNativeStartMT(event: MainThread.AnimationEvent) {
    'main thread'
    if (
      event.params.animation_name === 'sheet-translation'
      && nativeTransform.current
    ) {
      nativeTransform.current.confirmed = true
    }
  }

  function ownsNativeTransformMT() {
    'main thread'
    const active = nativeTransform.current
    if (!active) return false
    // A host can decline an off-window or unsupported animation without an event.
    if (!active.confirmed && Date.now() - active.startedAt > 80) {
      cancelNativeMT()
      return false
    }
    return true
  }

  function handleNativeCancelMT(event: MainThread.AnimationEvent) {
    'main thread'
    if (
      event.params.animation_name === 'sheet-translation'
      && nativeTransform.current
    ) {
      cancelNativeMT()
    }
  }

  function renderTranslationMT(
    values: number[],
    duration: number,
    settle = false,
    easing = 'linear',
  ) {
    'main thread'
    const element = mover?.current
    if (!element || typeof element.animate !== 'function') {
      cancelNativeMT()
      return
    }
    const options = {
      name: 'sheet-translation',
      duration,
      easing,
      fill: 'forwards' as const,
      '-x-ios-uikit': true,
      '-x-ios-begin-from-current-state': true,
    }
    // Reuse the name without cancelling. UIKit samples the visible transform
    // before replacing the first keyframe, including on a mid-settle re-grab.
    // Retargeting every move must not restart the host confirmation timeout.
    // A release starts a separate animation and needs its own confirmation.
    if (settle || !nativeTransform.current?.dragging) {
      nativeTransform.current = {
        startedAt: Date.now(),
        confirmed: false,
        dragging: !settle,
      }
    }
    try {
      nativeHandle.current = element.animate(
        values.map(v => ({ transform: `translate(0px, ${-v}px)` })),
        options,
      )
    } catch {
      // A host can reject the options synchronously. Let Motion finish the snap.
      cancelNativeMT()
    }
  }

  function renderDragMT(value: number) {
    'main thread'
    const previous = dragSegment.current
    if (!previous || previous.to === value) return
    const segment = retargetSheetDrag(previous, value, Date.now())
    dragSegment.current = segment
    renderTranslationMT(
      [segment.from, value],
      DRAG_DURATION_MS,
      false,
      `cubic-bezier(0.333333, ${segment.firstControl}, 0.666667, 1)`,
    )
  }

  function ensurePositionMT() {
    'main thread'
    if (!position.current) {
      position.current = createMotionValue(0)
    }
    return position.current
  }

  function stopAnimationMT(next?: 'drag' | 'animate') {
    'main thread'
    if (mover && next === 'drag') {
      const from = ensurePositionMT().get()
      dragSegment.current = {
        from,
        to: from,
        startedAt: Date.now(),
        firstControl: 0,
      }
    } else {
      dragSegment.current = null
    }
    if (!next) cancelNativeMT()
    animationMTRef.current = null
    if (!position.current) return
    position.current.stop()
  }

  function animateToMT(
    value: number,
    onArrival?: () => void,
    options?: SheetTransition,
  ) {
    'main thread'
    const complete = onArrival
    const config = options ?? defaultConfig
    stopAnimationMT('animate')
    const mv = ensurePositionMT()
    if (mover?.current) {
      const frames = getSheetTranslationFrames(
        mv.get(),
        value,
        mv.getVelocity(),
        config,
      )
      if (frames) renderTranslationMT(frames.values, frames.duration, true)
      else cancelNativeMT()
    }
    const animation: SheetAnimation = {
      value,
      complete,
      config,
      interrupted: false,
      startedAt: Date.now(),
    }
    animationMTRef.current = animation
    const onComplete = () => {
      'main thread'
      if (animationMTRef.current !== animation || animation.interrupted) return
      if (nativeTransform.current) cancelNativeMT()
      animationMTRef.current = null
      complete?.()
    }
    // mini animate's then() also runs on stop. Only arrival completes a snap.
    animate(
      mv,
      value,
      config.type === 'spring'
        ? {
          type: 'spring',
          stiffness: config.stiffness ?? 200,
          damping: config.damping ?? 60,
          mass: config.mass ?? 1,
          onComplete,
        }
        : {
          duration: (config.duration ?? 400) / 1000,
          ease: config.ease ?? (t => t),
          onComplete,
        },
    )
  }

  function interruptAnimationMT() {
    'main thread'
    const animation = animationMTRef.current
    if (!animation || animation.interrupted) return
    if (animation.config.type === 'tween') {
      animation.config = {
        ...animation.config,
        duration: Math.max(
          (animation.config.duration ?? 400)
            - (Date.now() - animation.startedAt),
          0,
        ),
      }
    }
    cancelNativeMT()
    animation.interrupted = true
    animationMTRef.current = animation
    if (!position.current) return
    position.current.stop()
  }

  function resumeAnimationMT() {
    'main thread'
    const animation = animationMTRef.current
    if (!animation?.interrupted) return
    // mini MotionValue retains velocity while stopped. Resume from rest.
    ensurePositionMT().updateVelocity(0)
    animateToMT(animation.value, animation.complete, animation.config)
  }

  useEffect(() => () => {
    runOnMainThread(stopAnimationMT)()
  }, [])

  function retargetAnimationMT(value: number, complete: () => void) {
    'main thread'
    const animation = animationMTRef.current
    if (!animation) return false
    if (animation.interrupted) {
      animation.value = value
      animation.complete = complete
      animationMTRef.current = animation
    } else {
      animateToMT(value, complete, animation.config)
    }
    return true
  }

  return {
    renderDragMT,
    handleNativeStartMT,
    handleNativeCancelMT,
    ownsNativeTransformMT,
    animateToMT,
    stopAnimationMT,
    interruptAnimationMT,
    resumeAnimationMT,
    retargetAnimationMT,
  }
}
