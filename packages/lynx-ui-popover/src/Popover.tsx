// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from '@lynx-js/react'

import { Button } from '@lynx-js/lynx-ui-button'
import { getEventDetail, log } from '@lynx-js/lynx-ui-common'
import { OverlayView } from '@lynx-js/lynx-ui-overlay'
import {
  Presence,
  PresenceContext,
  PresenceState,
  presenceClassVariants,
  renderPresenceChildren,
  resolveAnimationStatus,
  usePresenceAnimation,
  useVisibilityFromPresence,
} from '@lynx-js/lynx-ui-presence'
import type { CSSProperties, LayoutChangeEvent } from '@lynx-js/types'
import { clsx } from 'clsx'

import {
  getArrowDimensions,
  getTransformOrigin,
  resolveArrowSize,
} from './arrowGeometry'
import {
  arrow,
  computeFloating,
  getSide,
  offset,
  popoverPlatform,
} from './floating'
import type { Middleware } from './floating'
import { limitShift, shift } from './floating/shift'
import { size } from './floating/size'
import { PopoverMotionContext, PopoverPositionerContext } from './motionContext'
import type {
  PopoverAnchorProps,
  PopoverArrowProps,
  PopoverBackdropProps,
  PopoverContentProps,
  PopoverOverlayProps,
  PopoverPositionerProps,
  PopoverRootProps,
  PopoverTriggerProps,
} from './types'
import { PopoverContext, useElementInfoReducer } from './useElementInfoReducer'
import './style.css'

export const PopoverRoot = (
  props: PopoverRootProps,
) => {
  const {
    children,
    onClose,
    onOpen,
    show,
    onVisibleChange,
    defaultShow = false,
    forceMount = false,
    debugLog,
  } = props

  const [hasAnchor, setHasAnchor] = useState<boolean>(false)
  const isControlled = show !== undefined
  const [uncontrolledShow, setUncontrolledShow] = useState<boolean>(defaultShow)
  const actualShow = isControlled ? show : uncontrolledShow
  const {
    state,
    updatePresence,
    registerAnimation,
    markReady,
    animated,
    handleOpen,
    handleClose,
  } = usePresenceAnimation({
    show: actualShow,
    onOpen,
    onClose,
    enableDelay: true,
    waitForReady: true,
  })
  const { sharedInfo, updateRects: dispatchRects } = useElementInfoReducer()
  const updateRects = useCallback(
    (action: Parameters<typeof dispatchRects>[0]) => {
      dispatchRects(action)
      if (action.type === 'updateArrowCoords') markReady()
    },
    [dispatchRects, markReady],
  )
  const motionContextValue = useMemo(
    () => ({ register: registerAnimation, active: animated }),
    [registerAnimation, animated],
  )
  const contextValue = useMemo(
    () => ({
      sharedInfo,
      updateRects,
      forceMount,
      show: actualShow,
      setUncontrolledShow,
      hasAnchor,
      setHasAnchor,
      state,
      setPresenceState: updatePresence,
      onOpen: handleOpen,
      onClose: handleClose,
      isControlled,
      onVisibleChange,
      debugLog,
    }),
    [
      sharedInfo,
      updateRects,
      actualShow,
      forceMount,
      hasAnchor,
      setHasAnchor,
      setUncontrolledShow,
      state,
      updatePresence,
      handleOpen,
      handleClose,
      isControlled,
      onVisibleChange,
      debugLog,
    ],
  )

  return (
    <PopoverContext.Provider
      value={contextValue}
    >
      <PopoverMotionContext.Provider value={motionContextValue}>
        {children}
      </PopoverMotionContext.Provider>
    </PopoverContext.Provider>
  )
}

export const PopoverPositioner = (props: PopoverPositionerProps) => {
  const {
    children,
    placement = 'top',
    style,
    className,
    placementOffset = 0,
    autoAdjust,
    crossAxisOffset = 0,
    transition,
    popoverPositionerProps,
  } = props
  const {
    show,
    sharedInfo,
    updateRects,
    hasAnchor,
    state,
    setPresenceState,
    onClose,
    onOpen,
    debugLog,
  } = useContext(
    PopoverContext,
  )
  const { reference, floating, alternativeReference, maxContentSize } =
    sharedInfo
  const { offset: arrowOffset, size: arrowSize, dimensions } = sharedInfo.arrow
  const arrowDimensions = dimensions ?? { width: arrowSize, height: arrowSize }
  const transformOrigin = getTransformOrigin(placement, floating, {
    coords: sharedInfo.arrow.coords,
    dimensions: arrowDimensions,
  })
  const {
    x: anchorX,
    y: anchorY,
    width: anchorWidth,
    height: anchorHeight,
  } = (hasAnchor ? alternativeReference : undefined) ?? reference
  const { width: floatingWidth, height: floatingHeight } = floating
  const { width: arrowWidth, height: arrowHeight } = arrowDimensions
  const [positioned, setPositioned] = useState(false)
  const pendingOpen = useRef(false)
  const shouldPosition = show && (
    state === PresenceState.DelayedEntering || state === PresenceState.Entered
  )

  useEffect(() => {
    if (state === PresenceState.Left) setPositioned(false)
  }, [state])

  // CSS presence can finish before the anchor has been measured. Notify
  // callers when the content can actually be shown.
  useEffect(() => {
    if (!show) {
      pendingOpen.current = false
    } else if (positioned && pendingOpen.current) {
      pendingOpen.current = false
      onOpen?.()
    }
  }, [show, positioned, onOpen])

  useEffect(() => {
    if (
      !shouldPosition || (anchorWidth === 0 && anchorHeight === 0)
      || (floatingWidth === 0 && floatingHeight === 0)
    ) return

    // Updating the overlay's position may emit another layout event. Only
    // its size affects placement, so ignore its reported x and y here.
    const floatingRect = {
      x: 0,
      y: 0,
      width: floatingWidth,
      height: floatingHeight,
    }
    const anchor = {
      x: anchorX,
      y: anchorY,
      width: anchorWidth,
      height: anchorHeight,
    }
    const platform = popoverPlatform(floatingRect, anchor, {
      x: 0,
      y: 0,
      ...getArrowDimensions(
        { width: arrowWidth, height: arrowHeight },
        placement,
      ),
    })
    const offsetFromAnchor = arrowHeight + placementOffset
    const middleware: Middleware[] = [
      offset({ mainAxis: offsetFromAnchor, crossAxis: crossAxisOffset }),
    ]
    if (autoAdjust === 'shift') {
      middleware.push(shift({ crossAxis: true }))
    } else if (autoAdjust === 'size') {
      middleware.push(
        size(),
        shift({
          crossAxis: true,
          limiter: limitShift({
            crossAxis: true,
            mainAxis: true,
            offset: offsetFromAnchor,
          }),
        }),
      )
    }
    middleware.push(arrow({ padding: arrowOffset }))

    const params = {
      placement,
      platform,
      elements: { floating: floatingRect, reference: anchor },
      middleware,
      debugLog,
    }
    let cancelled = false

    log(!!debugLog, '[lynx-ui-popover] Compute Floating Params:', params)
    void computeFloating(params).then(result => {
      if (cancelled) return
      log(!!debugLog, '[lynx-ui-popover] Compute Floating Result:', result)
      const { x, y, middlewareData } = result
      const sizeLimits = middlewareData.size
      if (sizeLimits) {
        updateRects({
          type: 'updateMaxContentSize',
          dimension: {
            width: sizeLimits.availableWidth,
            height: sizeLimits.availableHeight,
          },
        })
      }
      updateRects({ type: 'updateFloatingCoords', coords: { x, y } })
      updateRects({
        type: 'updateArrowCoords',
        coords: {
          x: middlewareData.arrow?.x ?? null,
          y: middlewareData.arrow?.y ?? null,
        },
      })
      setPositioned(true)
    })

    return () => {
      cancelled = true
    }
  }, [
    shouldPosition,
    anchorX,
    anchorY,
    anchorWidth,
    anchorHeight,
    floatingWidth,
    floatingHeight,
    arrowWidth,
    arrowHeight,
    arrowOffset,
    placement,
    placementOffset,
    autoAdjust,
    crossAxisOffset,
    debugLog,
    updateRects,
  ])

  return (
    <Presence
      show={show}
      state={state}
      setPresenceState={setPresenceState}
      enableDelay={true}
      onClose={onClose}
      onOpen={() => {
        if (positioned) onOpen?.()
        else pendingOpen.current = true
      }}
      debugLog={debugLog}
    >
      <PopoverPositionerContext.Provider
        value={{ placement, transformOrigin }}
      >
        <PopoverOverlay
          positioned={positioned}
          placement={placement}
          style={{
            ...style,
            ...(maxContentSize
              && {
                maxWidth: maxContentSize.maxWidth,
                maxHeight: maxContentSize.maxHeight,
              }),
          }}
          className={className}
          placementOffset={placementOffset}
          transition={transition}
          popoverOverlayProps={popoverPositionerProps}
        >
          {children}
        </PopoverOverlay>
      </PopoverPositionerContext.Provider>
    </Presence>
  )
}

export const PopoverTrigger = (props: PopoverTriggerProps) => {
  const { style, children, className, onClick, disabled, transition } = props
  const { active: animated } = useContext(PopoverMotionContext)
  const {
    updateRects,
    setUncontrolledShow,
    state,
    show,
    isControlled,
    onVisibleChange,
  } = useContext(
    PopoverContext,
  )

  const resolveBusyState = (state: PresenceState) => {
    switch (state) {
      case PresenceState.Entering:
      case PresenceState.DelayedEntering:
      case PresenceState.Leaving:
        return true
      default:
        return false
    }
  }

  const busy = resolveBusyState(state)
  const actualDisabled = (busy && !animated) || disabled

  const handleLayoutChange = (e: LayoutChangeEvent) => {
    const { width = 0, height = 0, left: x = 0, top: y = 0 } = getEventDetail(e)
    updateRects({
      type: 'updateReference',
      rect: { width, height, x, y },
    })
  }

  const handleTriggered = () => {
    if (isControlled) {
      onVisibleChange?.(!show)
    } else {
      setUncontrolledShow?.(prev => !prev)
    }
    onClick?.()
  }

  const presenceClassName = presenceClassVariants({
    state,
    enableDelay: true,
    className,
    transition,
  })

  return (
    <Button
      buttonProps={{ 'bindlayoutchange': handleLayoutChange }}
      style={style}
      className={clsx(presenceClassName, {
        'ui-busy': busy,
      })}
      onClick={handleTriggered}
      disabled={actualDisabled}
    >
      {children}
    </Button>
  )
}

export const PopoverBackdrop = (props: PopoverBackdropProps) => {
  const { className, style, onClick, transition, ...restProps } = props
  const { active: animated } = useContext(PopoverMotionContext)
  const { state, setUncontrolledShow, isControlled, onVisibleChange } =
    useContext(PopoverContext)

  const resolveBusyState = (currentState: PresenceState) => {
    switch (currentState) {
      case PresenceState.Entering:
      case PresenceState.DelayedEntering:
      case PresenceState.Leaving:
        return true
      default:
        return false
    }
  }
  const busy = resolveBusyState(state)

  const handleTap = () => {
    if (isControlled) {
      onVisibleChange?.(false)
    } else {
      setUncontrolledShow?.(false)
    }
    onClick?.()
  }

  const presenceClassName = presenceClassVariants({
    state,
    enableDelay: true,
    className,
    transition,
  })

  return (
    <Button
      className={`lynx-ui-popover__backdrop ${presenceClassName}`}
      style={style}
      onClick={handleTap}
      disabled={busy && !animated}
      {...restProps}
    />
  )
}

export const PopoverAnchor = (props: PopoverAnchorProps) => {
  const { children, style, className, transition } = props
  const { setHasAnchor, updateRects, state } = useContext(
    PopoverContext,
  )

  useEffect(() => {
    setHasAnchor?.(true)
  }, [])

  const handleLayoutChange = (e: LayoutChangeEvent) => {
    const { width = 0, height = 0, left: x = 0, top: y = 0 } = getEventDetail(e)
    updateRects({
      type: 'updateAlternativeReference',
      rect: { width, height, x, y },
    })
  }
  const presenceClassName = presenceClassVariants({
    state,
    enableDelay: true,
    className,
    transition,
  })

  return (
    <view
      style={style}
      className={presenceClassName}
      bindlayoutchange={handleLayoutChange}
    >
      {children}
    </view>
  )
}

const PopoverOverlay = (
  props: PopoverOverlayProps & { positioned: boolean },
) => {
  const {
    positioned,
    className,
    style,
    children,
    container,
    transition,
    popoverOverlayProps,
  } = props
  const { controllers } = useContext(PresenceContext)
  const { state } = controllers
  const { active: animated } = useContext(PopoverMotionContext)
  const { sharedInfo, updateRects, show } = useContext(PopoverContext)
  const { floatingCoords } = sharedInfo
  const { x, y } = floatingCoords

  const handleLayoutChange = (e: LayoutChangeEvent) => {
    const { width = 0, height = 0, left = 0, top = 0 } = getEventDetail(e)
    updateRects({
      type: 'updateFloating',
      rect: {
        width,
        height,
        x: left,
        y: top,
      },
    })
  }

  const status = resolveAnimationStatus({ state, enableDelay: true })
  const presenceClassName = presenceClassVariants({
    state,
    enableDelay: true,
    className,
    transition,
  })

  const visibility = useVisibilityFromPresence(state)
  const wasVisible = useRef(false)
  if (
    state === PresenceState.DelayedEntering || state === PresenceState.Entered
    || state === PresenceState.Leaving
  ) {
    wasVisible.current = true
  } else if (state === PresenceState.Initial || state === PresenceState.Left) {
    wasVisible.current = false
  }
  const reopening = animated && show && state === PresenceState.Entering
    && wasVisible.current

  return (
    <OverlayView
      container={container}
      style={{ left: `${x}px`, top: `${y}px`, position: 'absolute' }}
      overlayViewProps={popoverOverlayProps}
    >
      <view
        bindlayoutchange={handleLayoutChange}
        className={presenceClassName}
        style={{
          ...style,
          visibility: positioned && (reopening || visibility === 'visible')
            ? 'visible'
            : 'hidden',
        }}
      >
        {renderPresenceChildren({ children, status })}
      </view>
    </OverlayView>
  )
}

export const PopoverContent = (props: PopoverContentProps) => {
  const { children, style, className, transition, popoverContentProps } = props
  const { animationHandlers, controllers } = useContext(PresenceContext)
  const state = controllers.state
  const { sharedInfo } = useContext(PopoverContext)
  const { maxContentSize } = sharedInfo
  const {
    handleKFStart,
    handleKFCancel,
    handleKFEnd,
    handleTransitionStart,
    handleTransitionCancel,
    handleTransitionEnd,
  } = animationHandlers

  const presenceClassName = presenceClassVariants({
    state,
    enableDelay: true,
    className,
    transition,
  })

  return (
    <view
      bindanimationstart={handleKFStart}
      bindanimationend={handleKFEnd}
      bindanimationcancel={handleKFCancel}
      bindtransitionstart={handleTransitionStart}
      bindtransitioncancel={handleTransitionCancel}
      bindtransitionend={handleTransitionEnd}
      event-through={false}
      // turn off Android offscreen drawing so the animation with opacity can work properly
      overlap={false}
      // Only show the toast when it's animating or showing
      style={{
        ...style,
        ...(maxContentSize
          && {
            maxWidth: maxContentSize.maxWidth,
            maxHeight: maxContentSize.maxHeight,
          }),
      }}
      className={presenceClassName}
      {...popoverContentProps}
    >
      {children}
    </view>
  )
}

export const PopoverArrow = (props: PopoverArrowProps) => {
  const {
    offset = 0,
    size,
    color = 'black',
    className,
    style,
    transition,
    children,
  } = props
  const custom = children != null

  const { sharedInfo, updateRects, state } = useContext(
    PopoverContext,
  )
  const presenceClassName = presenceClassVariants({
    state,
    enableDelay: true,
    className,
    transition,
  })
  const dimensions = resolveArrowSize(size, custom)
  const { width, height } = dimensions
  const rectangular = custom && typeof size !== 'number'

  useEffect(() => {
    updateRects({
      type: 'updateArrowInfo',
      info: { offset, size: height, dimensions },
    })
    return () => {
      updateRects({
        type: 'updateArrowInfo',
        info: { offset: 0, size: 0, dimensions: { width: 0, height: 0 } },
      })
    }
  }, [updateRects, offset, width, height])

  const { x, y } = sharedInfo.arrow.coords
  const placement = useContext(PopoverPositionerContext).placement
  const side = getSide(placement)
  const positionedDimensions = getArrowDimensions(dimensions, placement)

  const TRANSFORMS: Record<string, CSSProperties['transform']> = {
    top: `rotate(180deg) ${custom ? '' : 'translateX(50%)'}`,
    bottom: '',
    left: 'rotate(90deg)',
    right: 'rotate(270deg)',
  }

  const oppositeSide = {
    top: 'bottom',
    right: 'left',
    bottom: 'top',
    left: 'right',
  }[side]

  const effectiveSide = custom ? oppositeSide : side

  return (
    <view
      className={presenceClassName}
      style={{
        left: x == null ? '' : `${x}px`,
        top: y == null ? '' : `${y}px`,
        [oppositeSide]: `-${height}px`,
        position: 'absolute',
        transform: rectangular ? undefined : TRANSFORMS[effectiveSide],
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        ...(custom
          ? {
            width: `${positionedDimensions.width}px`,
            height: `${positionedDimensions.height}px`,
          }
          : {
            width: '0px',
            height: '0px',
            borderLeft: `${width / 2}px solid transparent`,
            borderRight: `${width / 2}px solid transparent`,
            borderBottom: `${height}px solid ${color}`,
          }),
        ...style,
      }}
    >
      {rectangular
        ? (
          <view
            className='lynx-ui-popover__arrow-content'
            overlap={false}
            style={{
              width: `${width}px`,
              height: `${height}px`,
              transform: TRANSFORMS[effectiveSide],
            }}
          >
            {children}
          </view>
        )
        : children}
    </view>
  )
}
