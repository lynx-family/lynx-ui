// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { view } from '../shared/elements.js'
import {
  css,
  demoSystem,
  jsx,
  one,
  part,
  raw,
  useControl,
  useEffect,
  useLatest,
  useRef,
  values,
} from '../shared/fixtures/jsx.js'

import { createSheet } from './index.js'

export const SheetView = 'sheet-view'
export const SheetPositioner = 'sheet-positioner'
export const SheetBackdrop = 'sheet-backdrop'
export const SheetHandle = 'view'
export const SheetBody = 'view'
export const SheetFooter = 'view'
export const SheetContent = 'sheet-content'
export const SheetNestedScrollContent = SheetContent
export function useSheetSurface(options = {}) {
  const surface = useRef()
  if (!surface.current) {
    const state = { ...options }
    const controller = {
      setFrame(frame) {
        state.frame = frame
        state.paint?.()
      },
      getViewportSize() {
        return {
          width: demoSystem.pixelWidth / demoSystem.pixelRatio,
          height: demoSystem.pixelHeight / demoSystem.pixelRatio,
        }
      },
      setCornerRadius(radius) {
        state.cornerRadius = radius
        state.paint?.()
      },
    }
    surface.current = { controllerRef: { current: controller }, state }
  }
  return surface.current
}
export function useSheetScrollGesture() {
  const state = useRef({ offset: 0 })
  return state
}
function findContent(children) {
  for (const child of values(children)) {
    if (child.type === SheetContent) return child.props
    if (child.type === SheetBackdrop) continue
    const subtree = typeof child.type === 'function'
      ? child.type(child.props)
      : child.props?.children
    if (subtree) {
      const found = findContent(subtree)
      if (found) return found
    }
  }
}
export function SheetRoot(p) {
  const holder = useControl(() => view(''))
  const state = useLatest(p)
  const area = part(p.children, SheetView)
  const positioner = part(p.children, SheetPositioner)
  const shade = part(p.children, SheetBackdrop)
  const body = findContent(p.children)
  const gesture = useSheetScrollGesture()
  const nested = typeof body?.children === 'function'
  const children = typeof body?.children === 'function'
    ? body.children({ scrollGesture: gesture })
    : body?.children
  const content = one(
    jsx('view', {
      className: body?.innerClassName,
      style: {
        display: 'flex',
        flexDirection: 'column',
        ...(nested
          ? { height: '100%' }
          : { flexShrink: 0, height: 'max-content' }),
        ...body?.innerStyle,
      },
    }, children),
  )
  const points = p.snapPoints ?? ['50%']
  const control = useControl(
    () => {
      const surface = body?.surface?.state
      function frameStyle() {
        if (!surface) return ''
        const frame = surface.frame ?? {}
        const inset = frame.insets ?? {}
        const radius = surface.cornerRadius
        const available =
          (positioner?.width ?? demoSystem.pixelWidth / demoSystem.pixelRatio)
          - (inset.left ?? 0) - (inset.right ?? 0)
        const resolveWidth = value =>
          typeof value === 'string' && value.endsWith('%')
            ? available * Number.parseFloat(value) / 100
            : value ?? available
        const width = Math.min(
          resolveWidth(frame.width),
          resolveWidth(frame.maxWidth),
        )
        return css({
          width,
          marginLeft: (inset.left ?? 0) + (available - width) / 2,
          transform: inset.bottom
            ? 'translateY(-' + inset.bottom + 'px)'
            : undefined,
          borderRadius: typeof radius === 'number' ? radius : undefined,
          borderTopLeftRadius: radius?.topLeft,
          borderTopRightRadius: radius?.topRight,
        })
      }
      const controller = createSheet(holder, {
        ...p,
        show: false,
        viewportSize: p.side && p.side !== 'bottom' && p.side !== 'top'
          ? positioner?.width
          : positioner?.height,
        viewportStyle: css({
          width: positioner?.width,
          height: positioner?.height,
          top: positioner?.insets?.top,
          left: positioner?.insets?.left,
        }),
        surfaceStyle: frameStyle(),
        snapAnimation: body?.snapAnimation,
        scrollOffset: () => gesture.current.offset,
        onDragStart: () => state.current['main-thread:onDragStart']?.(),
        onSnapStart: (...args) =>
          state.current['main-thread:onSnapStart']?.(...args),
        onPresenceChange: phase =>
          state.current['main-thread:onPresenceChange']?.(phase),
        content,
        contentClass: body?.className,
        className: area?.className,
        backdropClass: shade?.className,
        clickToClose: shade?.clickToClose,
        onSnapChange: (i, size) => state.current.onSnapChange?.(i, size),
        onClose: () => {
          state.current.onClose?.()
          state.current.onShowChange?.(false)
        },
        onOpen: () => {
          state.current.onOpen?.()
          state.current.onShowChange?.(true)
        },
      })
      if (surface) {
        surface.paint = () => controller.setSurfaceStyle(frameStyle())
      }
      return {
        ...controller,
        expand: config => controller.snapTo(points.length - 1, config),
        collapse: config => controller.snapTo(0, config),
        snapToIndex: controller.snapTo,
      }
    },
    [positioner?.width, positioner?.height, p.side],
    p.ref,
  )
  useEffect(() => {
    if (p.show ?? p.defaultShow) control.open()
    else if (p.show === false) control.close()
  }, [p.show, control])
  return raw(holder)
}
