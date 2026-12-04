// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import type { MainThreadRef } from '@lynx-js/react'

import type {
  SheetContentProps as PublicSheetContentProps,
  SheetNestedScrollContentProps as PublicSheetNestedScrollContentProps,
  SheetRootProps as PublicSheetRootProps,
  SheetBackdropProps,
  SheetFitBounds,
  SheetFitSnapPoint,
  SheetFooterProps,
  SheetGestureConfig,
  SheetGestureRelations,
  SheetHandleProps,
  SheetNestedScrollRenderProps,
  SheetRootRef,
  SheetSide,
  SheetSnapPoint,
  SheetSurfaceSize,
  SheetTransition,
  SheetTransitionSpring,
  SheetTransitionTween,
  SheetViewProps,
} from './index.docs'

export type {
  SheetBackdropProps,
  SheetFitBounds,
  SheetFitSnapPoint,
  SheetFooterProps,
  SheetGestureConfig,
  SheetGestureRelations,
  SheetHandleProps,
  SheetNestedScrollRenderProps,
  SheetRootRef,
  SheetSide,
  SheetSnapPoint,
  SheetSurfaceSize,
  SheetTransition,
  SheetTransitionSpring,
  SheetTransitionTween,
  SheetViewProps,
}

export interface SheetViewportInsets {
  top?: number
  right?: number
  bottom?: number
  left?: number
  start?: number
  end?: number
}

export interface SheetViewportSize {
  width: number
  height: number
}

export type SheetPresenceState = 'entering' | 'entered' | 'exiting' | 'exited'

export interface SheetSurfaceHandle {
  controllerRef: MainThreadRef<unknown>
}

export interface SheetContentProps extends PublicSheetContentProps {
  surface?: SheetSurfaceHandle
}

export interface SheetNestedScrollContentProps
  extends PublicSheetNestedScrollContentProps
{
  surface?: SheetSurfaceHandle
}

export interface SheetRootProps extends PublicSheetRootProps {
  'main-thread:onSnapStart'?: (
    index: number,
    value: number,
    animated: boolean,
  ) => void
  'main-thread:onDragStart'?: () => void
  'main-thread:onPositionChange'?: (position: number) => void
  'main-thread:onPresenceChange'?: (state: SheetPresenceState) => void
}
