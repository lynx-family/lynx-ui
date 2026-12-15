// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  runOnBackground,
  runOnMainThread,
  useEffect,
  useMainThreadRef,
  useRef,
} from '@lynx-js/react'

import { invokeByRef, useMemoizedFn } from '@lynx-js/lynx-ui-common'
import { PresenceState } from '@lynx-js/lynx-ui-presence'
import { createMotionValue } from '@lynx-js/motion/mini'
import type { MainThread, NodesRef } from '@lynx-js/types'

import { useSheetContext } from '../context'
import { findNearestSnap } from '../utils'
import { useSheetPresence } from './useSheetPresence'

const CLOSED = -1
const OFFSET_TOLERANCE = 1

interface ScrollRequest {
  id: number
  index: number
  animated: boolean
}

type QueuedMove = Omit<ScrollRequest, 'id'> & { keepOpenStop?: boolean }

interface ScrollInfo {
  scrollY?: number
}

interface ScrollSnapEvent {
  detail: { targetScrollTop: number }
}

export function useSheetScrollViewController(offsets: number[]) {
  const {
    autoOpen,
    forceMount,
    initialSnap = 0,
    show,
    onShowChange,
    onOpen,
    onClose,
    onUnmount,
    isCurrentOpenEpoch,
    openEpochMTRef,
    presenceStateMTRef: rootPresence,
    registerMethods,
    sheetProgress,
    onPositionChangeMT,
    onDragStartMT,
    onSnapStartMT,
    onPresenceChangeMT,
    onSnapChange,
  } = useSheetContext()
  const nativeView = useMainThreadRef<MainThread.Element | null>(null)
  const scrollRef = useRef<NodesRef>(null)
  const header = useMainThreadRef<MainThread.Element | null>(null)
  const layoutReady = useMainThreadRef(false)
  const values = useMainThreadRef(offsets)
  const position = useMainThreadRef(0)
  const totalOffset = useMainThreadRef(0)
  const shifted = useMainThreadRef(0)
  const settledIndex = useMainThreadRef(initialSnap)
  const requestId = useMainThreadRef(0)
  const dispatchedId = useMainThreadRef(0)
  const pending = useMainThreadRef<ScrollRequest | null>(null)
  const layoutSeen = useRef(false)
  const queuedMove = useRef<QueuedMove | null>(
    autoOpen ? { index: initialSnap, animated: true } : null,
  )
  const touching = useMainThreadRef(false)
  const dragged = useMainThreadRef(false)
  const notifiedDrag = useMainThreadRef(false)
  const deferredEnd = useMainThreadRef<number | null>(null)
  const beganInRows = useMainThreadRef(false)
  const snapping = useMainThreadRef(true)
  const snapFloor = useMainThreadRef(0)
  const previousShow = useRef(show)
  const requestedShow = useRef<boolean | null>(null)

  const requestVisibility = useMemoizedFn(
    (visible: boolean, epoch?: number) => {
      if (isCurrentOpenEpoch && !isCurrentOpenEpoch(epoch)) return
      requestedShow.current = visible
      onShowChange?.(visible)
    },
  )
  const { presenceStateMTRef, enter, entered, leave, left } = useSheetPresence(
    {
      onEntered: onOpen,
      onDismiss: onClose,
      onUnmount,
      onBeforeDismiss: epoch => requestVisibility(false, epoch),
      onPresenceChangeMT,
    },
    rootPresence,
    openEpochMTRef,
  )

  function expandedMT() {
    'main thread'
    return values.current[values.current.length - 1]
  }

  function updatePositionMT(offset: number) {
    'main thread'
    totalOffset.current = offset
    const expanded = expandedMT()
    const extent = Math.max(0, Math.min(offset, expanded))
    const rows = Math.max(0, offset - expanded)
    if (header.current && rows !== shifted.current) {
      header.current.setStyleProperty('transform', `translateY(${rows}px)`)
      shifted.current = rows
    }
    const inRows = rows > OFFSET_TOLERANCE
    const floor = beganInRows.current ? expanded : 0
    if (
      nativeView.current
      && (snapping.current === inRows || snapFloor.current !== floor)
    ) {
      nativeView.current.setAttribute(
        'item-snap',
        inRows ? {} : { factor: 0, offset: floor },
      )
      snapping.current = !inRows
      snapFloor.current = floor
    }
    if (extent === position.current) return
    position.current = extent
    if (!sheetProgress.current) sheetProgress.current = createMotionValue(0)
    sheetProgress.current.set(Math.min(1, extent / values.current[0]))
    onPositionChangeMT?.(extent)
  }

  function completeMT(index: number) {
    'main thread'
    pending.current = null
    dragged.current = false
    if (index === CLOSED) {
      if (presenceStateMTRef.current === PresenceState.Left) return
      leave()
      if (forceMount) {
        nativeView.current?.setAttribute('user-interaction-enabled', false)
      }
      left()
      return
    }
    if (settledIndex.current !== index) {
      settledIndex.current = index
      if (onSnapChange) {
        runOnBackground(onSnapChange)(index, values.current[index])
      }
    }
    if (presenceStateMTRef.current === PresenceState.Entering) entered()
  }

  function confirmMoveMT(id: number, offset: number) {
    'main thread'
    const request = pending.current
    if (request?.id !== id) return
    const target = request.index === CLOSED ? 0 : values.current[request.index]
    if (Math.abs(offset - target) <= OFFSET_TOLERANCE) {
      updatePositionMT(offset)
      completeMT(request.index)
    }
  }

  const scrollTo = useMemoizedFn(
    (id: number, index: number, animated: boolean) => {
      const node = scrollRef.current
      if (!node) return
      void invokeByRef(scrollRef, 'scrollTo', {
        index: index + 1,
        smooth: animated,
      })
        .then(() => {
          if (scrollRef.current !== node) return
          return invokeByRef(scrollRef, 'getScrollInfo').then((result) => {
            if (scrollRef.current !== node) return
            const { scrollY } = result as ScrollInfo
            if (typeof scrollY === 'number' && Number.isFinite(scrollY)) {
              runOnMainThread(confirmMoveMT)(id, scrollY)
            }
          })
        })
        .catch(() => {
          // A detached view can reject an outstanding native command.
        })
    },
  )

  function startPendingMT(notify: boolean) {
    'main thread'
    const node = nativeView.current
    const request = pending.current
    if (
      !layoutReady.current || !node || !request
      || request.id === dispatchedId.current
    ) return
    dispatchedId.current = request.id
    const { index, animated } = request
    const target = index === CLOSED ? 0 : values.current[index]
    if (index === CLOSED) {
      if (presenceStateMTRef.current === PresenceState.Left) {
        pending.current = null
        runOnBackground(onUnmount)(openEpochMTRef?.current)
        return
      }
      leave()
    } else if (
      presenceStateMTRef.current === PresenceState.Left
      || presenceStateMTRef.current === PresenceState.Leaving
    ) {
      node.setAttribute('user-interaction-enabled', true)
      enter()
    } else if (notify && presenceStateMTRef.current === PresenceState.Entered) {
      onSnapStartMT?.(index, target, animated)
    }
    runOnBackground(scrollTo)(request.id, index, animated)
  }

  function moveMT(index: number, animated: boolean, keepOpenStop = false) {
    'main thread'
    if (keepOpenStop && presenceStateMTRef.current === PresenceState.Entered) {
      return
    }
    if (index !== CLOSED && values.current[index] === undefined) return
    pending.current = { id: ++requestId.current, index, animated }
    startPendingMT(true)
  }

  function syncOffsetsMT(next: number[]) {
    'main thread'
    const previous = values.current
    if (
      previous.length === next.length
      && previous.every((value, index) => value === next[index])
    ) return
    values.current = next
    if (!layoutReady.current || touching.current || dragged.current) return
    const oldRequest = pending.current
    if (!oldRequest && presenceStateMTRef.current === PresenceState.Left) return
    const index = Math.min(
      oldRequest?.index ?? settledIndex.current,
      next.length - 1,
    )
    pending.current = {
      id: ++requestId.current,
      index,
      animated: oldRequest?.animated ?? false,
    }
    startPendingMT(false)
  }

  function onLayoutMT() {
    'main thread'
    if (layoutReady.current) return
    layoutReady.current = true
    if (forceMount) {
      nativeView.current?.setAttribute('user-interaction-enabled', false)
    }
  }

  function setNativeViewMT(node: MainThread.Element | null) {
    'main thread'
    nativeView.current = node
    if (node && layoutReady.current) {
      if (pending.current) startPendingMT(false)
      else if (
        forceMount && presenceStateMTRef.current === PresenceState.Left
      ) {
        node.setAttribute('user-interaction-enabled', false)
      }
    }
  }

  const requestMove = useMemoizedFn(
    (index: number, animated?: boolean, keepOpenStop?: boolean) => {
      const smooth = animated ?? true
      if (!layoutSeen.current) {
        queuedMove.current = { index, animated: smooth, keepOpenStop }
        return
      }
      runOnMainThread(moveMT)(index, smooth, keepOpenStop)
    },
  )
  const onLayout = useMemoizedFn(() => {
    if (layoutSeen.current) return
    layoutSeen.current = true
    const request = queuedMove.current
    queuedMove.current = null
    runOnMainThread(onLayoutMT)()
    if (request) {
      requestMove(request.index, request.animated, request.keepOpenStop)
    }
  })

  function onTouchStartMT(inBody: boolean) {
    'main thread'
    touching.current = true
    dragged.current = false
    notifiedDrag.current = false
    deferredEnd.current = null
    beganInRows.current = inBody
      && totalOffset.current > expandedMT() + OFFSET_TOLERANCE
  }

  function onScrollMT(offset: number) {
    'main thread'
    if (
      touching.current && !dragged.current && totalOffset.current !== offset
    ) {
      dragged.current = true
      pending.current = null
      if (presenceStateMTRef.current === PresenceState.Leaving) {
        enter()
        runOnBackground(requestVisibility)(true, openEpochMTRef?.current)
      }
    }
    if (
      touching.current && !notifiedDrag.current
      && Math.min(offset, expandedMT()) !== position.current
    ) {
      notifiedDrag.current = true
      onDragStartMT?.()
    }
    if (totalOffset.current !== offset) deferredEnd.current = null
    updatePositionMT(offset)
  }

  function onSnapMT(event: ScrollSnapEvent) {
    'main thread'
    if (
      pending.current || presenceStateMTRef.current !== PresenceState.Entered
    ) return
    const target = event.detail.targetScrollTop
    const index = values.current.findIndex(value =>
      Math.abs(value - target) <= OFFSET_TOLERANCE
    )
    if (index >= 0) onSnapStartMT?.(index, values.current[index], true)
  }

  function onScrollEndMT(offset: number) {
    'main thread'
    if (touching.current) {
      deferredEnd.current = offset
      return
    }
    if (presenceStateMTRef.current === PresenceState.Left) return
    const request = pending.current
    const expanded = expandedMT()
    if (request) {
      const target = request.index === CLOSED
        ? 0
        : values.current[request.index]
      if (Math.abs(offset - target) <= OFFSET_TOLERANCE) {
        updatePositionMT(offset)
        completeMT(request.index)
      }
      return
    }
    updatePositionMT(offset)
    if (offset <= OFFSET_TOLERANCE) {
      completeMT(CLOSED)
      return
    }
    const { index, value } = findNearestSnap(offset, values.current, expanded)
    if (
      offset >= expanded - OFFSET_TOLERANCE
      || Math.abs(offset - value) <= OFFSET_TOLERANCE
    ) {
      completeMT(index)
    } else {
      // Layout changes can leave the native scroller between newly resolved stops.
      moveMT(beganInRows.current ? values.current.length - 1 : index, true)
    }
  }

  function onTouchEndMT() {
    'main thread'
    touching.current = false
    const offset = deferredEnd.current
    deferredEnd.current = null
    if (offset !== null) onScrollEndMT(offset)
  }

  const isLepus = typeof __LEPUS__ !== 'undefined' && __LEPUS__
  if (!isLepus) {
    registerMethods({
      snapTo: (index, opts) => {
        requestedShow.current = true
        const target = Number.isFinite(index)
          ? Math.max(0, Math.min(Math.trunc(index), offsets.length - 1))
          : initialSnap
        requestMove(target, opts?.animate)
      },
      show: opts => {
        requestedShow.current = true
        requestMove(initialSnap, opts?.animate, true)
      },
      close: opts => {
        requestedShow.current = false
        requestMove(CLOSED, opts?.animate)
      },
      expand: opts => {
        requestedShow.current = true
        requestMove(offsets.length - 1, opts?.animate)
      },
      collapse: opts => {
        requestedShow.current = true
        requestMove(0, opts?.animate)
      },
    })
  }
  useEffect(() => () => registerMethods(null), [registerMethods])

  const layoutKey = offsets.join(',')
  useEffect(() => {
    runOnMainThread(syncOffsetsMT)(layoutKey.split(',').map(Number))
  }, [layoutKey])

  useEffect(() => {
    const request = requestedShow.current
    requestedShow.current = null
    if (show === previousShow.current) return
    previousShow.current = show
    if (show !== request) requestMove(show ? initialSnap : CLOSED)
  }, [show, initialSnap, requestMove])

  return {
    scrollRef,
    setNativeViewMT,
    header,
    onLayout,
    onTouchStartMT,
    onTouchEndMT,
    onScrollMT,
    onSnapMT,
    onScrollEndMT,
  }
}
