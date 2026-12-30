// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { runOnBackground, useMainThreadRef } from '@lynx-js/react'
import type { MainThreadRef } from '@lynx-js/react'

import { PresenceState } from '@lynx-js/lynx-ui-presence'
import { createMotionValue } from '@lynx-js/motion/mini'
import type { MotionValue } from '@lynx-js/motion/mini'

import { useSheetPresence } from './useSheetPresence'
import type { SheetRootProps, SheetTransition } from '../types'

export interface SheetControllerOptions {
  onEntered?: () => void
  onDismiss?: () => void
  onUnmount?: (closedEpoch?: number) => void
  onBeforeDismiss?: (leavingEpoch?: number) => void
  onResurrected?: () => void
  onPresenceChangeMT?: SheetRootProps['main-thread:onPresenceChange']
  presenceStateMTRef?: MainThreadRef<PresenceState>
  openEpochMTRef?: MainThreadRef<number>
}

export interface SheetControllerAnimationDeps {
  yRef: MainThreadRef<MotionValue<number>>
  stopAnimationMT: (next?: 'drag' | 'animate') => void
  animateToMT: (
    value: number,
    cb?: () => void,
    config?: SheetTransition,
  ) => void
  getTargetForSnap: (index: number) => number
  getResolvedSnapPointValues: () => number[]
  onSnapChangeMT: (index: number, value: number) => void
  onSnapStartMT?: SheetRootProps['main-thread:onSnapStart']
  onDragStartNotifyMT?: SheetRootProps['main-thread:onDragStart']
  onOpeningMT?: (entryTargetSize?: number) => void
  onEntryTargetMT?: (entryTargetSize: number) => void
  onDraggingMT?: () => void
  onClosedBeforeEntryMT?: () => void
  onSettledMT?: () => void
  getPresenceTransitionMT: (entering: boolean) => SheetTransition
  initialSnap: number
  retargetAnimationMT?: (value: number, complete: () => void) => boolean
}

/**
 * Centralized controller for Sheet state transitions.
 * All state transitions (enter, entered, leave, left) flow through this controller.
 * This ensures consistent state management and prevents duplicate callbacks.
 */
export function useSheetController(
  options: SheetControllerOptions,
  deps: SheetControllerAnimationDeps,
) {
  const {
    onEntered,
    onDismiss,
    onUnmount,
    onBeforeDismiss,
    onResurrected,
    onPresenceChangeMT,
    presenceStateMTRef: presenceStateMTRefProp,
    openEpochMTRef,
  } = options

  const {
    yRef,
    stopAnimationMT,
    animateToMT,
    getTargetForSnap,
    getResolvedSnapPointValues,
    onSnapChangeMT,
    onSnapStartMT,
    onDragStartNotifyMT,
    onOpeningMT,
    onEntryTargetMT,
    onDraggingMT,
    onClosedBeforeEntryMT,
    onSettledMT,
    getPresenceTransitionMT,
    initialSnap,
    retargetAnimationMT,
  } = deps

  const {
    presenceStateMTRef,
    enter,
    entered,
    leave,
    left,
  } = useSheetPresence(
    {
      onEntered,
      onDismiss,
      onUnmount,
      onBeforeDismiss,
      onPresenceChangeMT,
    },
    presenceStateMTRefProp,
    openEpochMTRef,
  )

  // Pending snap index and options (for 'fit' snap points that resolve after layout)
  const pendingSnapMTRef = useMainThreadRef<
    {
      index: number
      isEntry: boolean
      fromClosed?: boolean
      animate?: boolean
      animationConfig?: SheetTransition
    } | null
  >(null)
  const activeSnapMTRef = useMainThreadRef<number | null>(null)

  function beginOpeningMT(entryTargetSize?: number) {
    'main thread'
    if (
      presenceStateMTRef.current === PresenceState.Left
      || presenceStateMTRef.current === PresenceState.Leaving
    ) {
      onOpeningMT?.(entryTargetSize)
    }
    enter()
  }

  /**
   * Complete a snap transition - handle state changes after animation
   */
  function completeSnapTransition(index: number, value: number) {
    'main thread'
    if (presenceStateMTRef.current === PresenceState.Entering) {
      onSnapChangeMT(index, value)
      entered()
      onSettledMT?.()
    } else if (presenceStateMTRef.current === PresenceState.Entered) {
      // Already entered, just update snap index
      onSnapChangeMT(index, value)
      onSettledMT?.()
    }
    // If Leaving/Left, close animation took over - do nothing
  }

  /**
   * Snap to a specific snap point index
   */
  function snapToMT(
    index: number,
    opts?: {
      animate?: boolean
      animationConfig?: SheetTransition
      isEntry?: boolean
      fromClosed?: boolean
    },
  ) {
    'main thread'
    const wasClosingOrClosed = presenceStateMTRef.current === PresenceState.Left
      || presenceStateMTRef.current === PresenceState.Leaving
    const fromClosed = opts?.fromClosed === true || wasClosingOrClosed
    const target = getTargetForSnap(index)
    const values = getResolvedSnapPointValues()
    if (wasClosingOrClosed) {
      onOpeningMT?.(target >= 0 ? target : undefined)
      enter()
    }

    // If target is -1, snap point not yet resolved (e.g., 'fit')
    // Queue for later when layout completes
    if (target === -1) {
      pendingSnapMTRef.current = {
        index,
        isEntry: opts?.isEntry === true
          || (fromClosed && index === initialSnap),
        fromClosed,
        animate: opts?.animate,
        animationConfig: opts?.animationConfig,
      }
      return
    }

    if (fromClosed && !wasClosingOrClosed) {
      onEntryTargetMT?.(target)
    }

    stopAnimationMT(opts?.animate === false ? undefined : 'animate')
    const defaultConfig = opts?.isEntry
      ? getPresenceTransitionMT(true)
      : undefined

    const clampedIndex = Math.max(0, Math.min(index, values.length - 1))
    // A new snap can interrupt the opening animation before presence reaches
    // Entered, and an imperative snap from closed to a non-initial snap index
    // must notify onSnapStartMT so surface transitions run immediately.
    const isInitialEntry = opts?.isEntry === true
      || (fromClosed && clampedIndex === initialSnap)
    activeSnapMTRef.current = clampedIndex
    if (!fromClosed && !isInitialEntry) {
      onDraggingMT?.()
    }
    if (!isInitialEntry) {
      onSnapStartMT?.(
        clampedIndex,
        values[clampedIndex],
        opts?.animate !== false,
      )
    }

    if (opts?.animate === false) {
      if (!yRef.current) yRef.current = createMotionValue(0)
      yRef.current.jump(target)
      completeSnapTransition(index, values[clampedIndex])
    } else {
      animateToMT(
        target,
        () => {
          'main thread'
          completeSnapTransition(index, values[clampedIndex])
        },
        opts?.animationConfig ?? defaultConfig,
      )
    }
  }

  /**
   * Show the sheet - animate to initial snap point
   */
  function showMT(opts?: {
    animate?: boolean
    animationConfig?: SheetTransition
  }) {
    'main thread'
    if (presenceStateMTRef.current === PresenceState.Entered) {
      return
    }
    if (presenceStateMTRef.current === PresenceState.Entering) {
      if (opts?.animate === false || opts?.animationConfig !== undefined) {
        snapToMT(initialSnap, {
          animate: opts.animate,
          animationConfig: opts.animationConfig,
          isEntry: true,
        })
      }
      return
    }

    const initialTarget = getTargetForSnap(initialSnap)
    beginOpeningMT(initialTarget >= 0 ? initialTarget : undefined)
    snapToMT(initialSnap, {
      animate: opts?.animate,
      animationConfig: opts?.animationConfig,
      isEntry: true,
      fromClosed: true,
    })
  }

  /**
   * Close the sheet - animate to y=0 and unmount
   */
  function closeMT(opts?: {
    animate?: boolean
    animationConfig?: SheetTransition
  }) {
    'main thread'
    // Guard: skip if already closing
    if (presenceStateMTRef.current === PresenceState.Leaving) {
      return
    }
    if (presenceStateMTRef.current === PresenceState.Left) {
      activeSnapMTRef.current = null
      pendingSnapMTRef.current = null
      onClosedBeforeEntryMT?.()
      if (onUnmount) {
        runOnBackground(onUnmount)(openEpochMTRef?.current)
      }
      return
    }

    activeSnapMTRef.current = null
    pendingSnapMTRef.current = null
    stopAnimationMT(opts?.animate === false ? undefined : 'animate')
    leave()
    const target = 0

    if (opts?.animate === false) {
      if (!yRef.current) yRef.current = createMotionValue(0)
      yRef.current.jump(target)
      left()
    } else {
      const config = opts?.animationConfig ?? getPresenceTransitionMT(false)
      animateToMT(
        target,
        () => {
          'main thread'
          // Only complete if still in Leaving state (not interrupted)
          if (presenceStateMTRef.current === PresenceState.Leaving) {
            left()
          }
        },
        config,
      )
    }
  }

  /**
   * Called when user drags during close animation to resurrect the sheet
   */
  function resurrectMT() {
    'main thread'
    // Guard: only resurrect if currently closing
    if (presenceStateMTRef.current !== PresenceState.Leaving) {
      return
    }

    stopAnimationMT('drag')
    enter()

    // Notify background to sync React show state
    if (onResurrected) {
      runOnBackground(onResurrected)()
    }
  }

  /**
   * Called when pending snap point is resolved (e.g., 'fit' after layout)
   */
  function resolvePendingSnapMT() {
    'main thread'
    const pending = pendingSnapMTRef.current
    if (!pending) return

    pendingSnapMTRef.current = null
    snapToMT(pending.index, {
      isEntry: pending.isEntry,
      fromClosed: pending.fromClosed,
      animate: pending.animate,
      animationConfig: pending.animationConfig,
    })
  }

  /**
   * Stop running animations or resurrect a closing sheet during an active drag
   * rebase without re-emitting the public `onDragStart` callback.
   */
  function onDragRebaseMT() {
    'main thread'
    activeSnapMTRef.current = null
    if (presenceStateMTRef.current === PresenceState.Leaving) {
      resurrectMT()
    } else {
      stopAnimationMT('drag')
    }
    onDraggingMT?.()
  }

  /**
   * Called by gesture handler when user starts a sheet drag
   */
  function onDragStartMT() {
    'main thread'
    onDragRebaseMT()
    onDragStartNotifyMT?.()
  }

  /**
   * Called by gesture handler when drag ends - snap to nearest point or close
   */
  function onDragEndSnapMT(
    index: number,
    opts?: { animationConfig?: SheetTransition },
  ) {
    'main thread'
    snapToMT(index, opts)
  }

  /**
   * Called by gesture handler when drag ends in dismiss zone
   */
  function onDragEndCloseMT(opts?: { animationConfig?: SheetTransition }) {
    'main thread'
    activeSnapMTRef.current = null
    pendingSnapMTRef.current = null
    // Transition to close if not already
    if (
      presenceStateMTRef.current !== PresenceState.Leaving
      && presenceStateMTRef.current !== PresenceState.Left
    ) {
      leave()
    }

    const target = 0
    animateToMT(
      target,
      () => {
        'main thread'
        if (presenceStateMTRef.current === PresenceState.Leaving) {
          left()
        }
      },
      opts?.animationConfig ?? getPresenceTransitionMT(false),
    )
  }

  /** Reconcile local geometry without opening, firing a snap-start, or moving a drag. */
  function reconcileSnapMT(previousOffsets: number[]) {
    'main thread'
    if (
      presenceStateMTRef.current === PresenceState.Leaving
      || presenceStateMTRef.current === PresenceState.Left
    ) return
    if (pendingSnapMTRef.current) {
      resolvePendingSnapMT()
      return
    }
    const index = activeSnapMTRef.current
    if (index === null) return
    const target = getTargetForSnap(index)
    const value = getResolvedSnapPointValues()[index]
    if (target < 0 || target === previousOffsets[index]) return
    if (presenceStateMTRef.current === PresenceState.Entering) {
      onEntryTargetMT?.(target)
    }
    const complete = () => {
      'main thread'
      completeSnapTransition(index, value)
    }
    if (retargetAnimationMT?.(target, complete)) return
    const currentY = yRef.current ? yRef.current.get() : 0
    if (Math.abs(currentY - previousOffsets[index]) < 0.5) {
      if (!yRef.current) yRef.current = createMotionValue(0)
      yRef.current.jump(target)
      complete()
    }
  }

  function canSettleHandoffMT() {
    'main thread'
    return (
      presenceStateMTRef.current !== PresenceState.Leaving
      && presenceStateMTRef.current !== PresenceState.Left
      && activeSnapMTRef.current === null
      && pendingSnapMTRef.current === null
    )
  }

  return {
    presenceStateMTRef,
    // Commands
    showMT,
    closeMT,
    snapToMT,
    // Gesture handlers
    onDragStartMT,
    onDragRebaseMT,
    onDragEndSnapMT,
    onDragEndCloseMT,
    canSettleHandoffMT,
    resurrectMT,
    // Layout helpers
    resolvePendingSnapMT,
    reconcileSnapMT,
  }
}
