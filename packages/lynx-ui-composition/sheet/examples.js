// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { List } from '../list/examples.js'
import { append, flush, styled, view } from '../shared/elements.js'
import {
  css,
  demoSystem,
  jsx,
  one,
  part,
  provide,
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
const bodyLayout = {}
export function SheetBody(p) {
  const layout = bodyLayout.current
  const slot = useRef()
  const inner = useRef()
  const insets = p.viewportInsets ?? {}
  const style = {
    ...(layout.nested
      && (layout.horizontal
        ? { flexGrow: 1, flexShrink: 1, minWidth: 0, height: '100%' }
        : { flexGrow: 1, flexShrink: 1, minHeight: 0, width: '100%' })),
    ...p.style,
  }
  const start = layout.horizontal ? (insets.left ?? 0) : (insets.top ?? 0)
  const end = layout.horizontal ? (insets.right ?? 0) : (insets.bottom ?? 0)
  layout.update = () => {
    if (!inner.current) return
    // Only the portion of the unsafe band that intersects the body counts.
    // Layout top can be in window coordinates on iOS. The space above the
    // flex slot follows from the panel and slot heights, independent of its
    // current translation. This also accounts for the handle and title.
    const above = layout.nested && !layout.horizontal && slot.height
      ? Math.max(0, (layout.extent ?? 0) - slot.height)
      : 0
    const top = Math.max(0, (insets.top ?? 0) - layout.top - above)
    const right = Math.max(0, (insets.right ?? 0) - layout.right)
    const bottom = Math.max(0, (insets.bottom ?? 0) - layout.bottom)
    const left = Math.max(0, (insets.left ?? 0) - layout.left)
    const padding = [top, right, bottom, left].join('px ') + 'px'
    if (slot.padding === padding) return
    slot.padding = padding
    styled(inner.current, slot.style + ';padding:' + padding)
    return true
  }
  slot.style = layout.nested
    ? 'display:flex;flex-direction:column;flex:1;' + (layout.horizontal
      ? 'min-width:0;height:100%'
      : 'min-height:0;width:100%')
    : 'display:flex;flex-direction:column;width:100%'
  if (start || end) slot.style += ';overflow:hidden'
  return jsx(
    'view',
    {
      ref: inner,
      style: slot.style,
      bindlayoutchange: event => {
        slot.height = event.detail.height
        if (layout.update()) flush()
      },
    },
    jsx(
      'view',
      { ...p.bodyViewProps, className: p.className, style },
      p.children,
    ),
  )
}
export const SheetFooter = 'view'
export const SheetContent = 'sheet-content'
export const SheetNestedScrollContent = 'sheet-nested-content'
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
          width: state.viewport?.width
            ?? demoSystem.pixelWidth / demoSystem.pixelRatio,
          height: state.viewport?.height
            ?? demoSystem.pixelHeight / demoSystem.pixelRatio,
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
  const state = useRef({ offset: 0, List })
  return bodyLayout.current?.gesture ?? state
}
function findContent(children) {
  for (const child of values(children)) {
    if (child.type === SheetContent) return child.props
    if (child.type === SheetNestedScrollContent) {
      return { ...child.props, nested: true }
    }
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
  state.currentStyle = body?.style
  const gesture = useSheetScrollGesture()
  const nested = body?.nested || typeof body?.children === 'function'
  const children = typeof body?.children === 'function'
    ? body.children({ scrollGesture: gesture })
    : body?.children
  const layout = useRef({ top: 0, left: 0, bottom: 0, right: 0 }).current
  layout.nested = nested
  layout.gesture = gesture
  layout.horizontal = ['left', 'right', 'start', 'end'].includes(p.side)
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
    }, provide(bodyLayout, layout, children)),
  )
  const decorations = values([area?.children, positioner?.children])
    .filter(child => child.type === 'view')
  const guide = one(decorations, 'guide')
  const points = p.snapPoints ?? ['50%']
  const surface = body?.surface?.state
  if (surface) surface.viewport = positioner
  const localBackdrop = part(positioner?.children, SheetBackdrop)
  const viewport = css({
    width: positioner?.width,
    height: positioner?.height,
    top: positioner?.insets?.top,
    left: positioner?.insets?.left,
  })
  const control = useControl(
    () => {
      function frameStyle() {
        if (!surface) return ''
        const frame = surface.frame ?? {}
        const inset = frame.insets ?? {}
        const radius = surface.cornerRadius
        const available = (surface.viewport?.width
          ?? demoSystem.pixelWidth / demoSystem.pixelRatio)
          - (inset.left ?? 0) - (inset.right ?? 0)
        const resolveWidth = value =>
          typeof value === 'string' && value.endsWith('%')
            ? available * Number.parseFloat(value) / 100
            : value ?? available
        const width = Math.min(
          resolveWidth(frame.width),
          resolveWidth(frame.maxWidth),
        )
        const extra = (available - width) / 2
        layout.left = (inset.left ?? 0) + extra
        layout.right = (inset.right ?? 0) + extra
        layout.bottom = inset.bottom ?? 0
        return css({
          ...state.currentStyle,
          width,
          position: 'relative',
          left: layout.left,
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
        viewportStyle: localBackdrop ? viewport : '',
        positionerStyle: localBackdrop ? '' : viewport,
        onVisibleSize: (size, extent, largest, viewportSize) => {
          const scroll = gesture.current
          const canScroll = size >= largest - 0.5
          if (scroll.element && scroll.enabled !== canScroll) {
            scroll.enabled = canScroll
            __SetAttribute(scroll.element, 'block-native-event', !canScroll)
            __SetAttribute(scroll.element, 'enable-scroll', canScroll)
            if (__GetTag(scroll.element) === 'scroll-view') {
              __SetAttribute(scroll.element, 'scroll-y', canScroll)
            }
          }
          layout.extent = extent
          const height = surface?.viewport?.height ?? positioner?.height
            ?? viewportSize
            ?? demoSystem.pixelHeight / demoSystem.pixelRatio
          if (layout.horizontal) {
            const width = positioner?.width ?? viewportSize
              ?? demoSystem.pixelWidth / demoSystem.pixelRatio
            const fromLeft = p.side === 'left'
              || p.side === (p.enableRTL ? 'end' : 'start')
            layout.left = fromLeft ? 0 : width - size
            layout.right = fromLeft ? width - size : 0
          } else if (p.side === 'top') layout.bottom = height - size
          else layout.top = height - size - layout.bottom
          layout.update?.()
        },
        surfaceStyle: frameStyle(),
        snapAnimation: body?.snapAnimation,
        scrollOffset: () => gesture.current.offset,
        scrollBy: gesture.current.element
          ? offset => {
            __InvokeUIMethod(
              gesture.current.element,
              'scrollBy',
              { offset },
              () => {},
            )
          }
          : undefined,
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
    [localBackdrop ? viewport : Boolean(viewport), p.side],
    p.ref,
  )
  useEffect(() => {
    if (guide) {
      append(control.element, guide)
      return () => __RemoveElement(control.element, guide)
    }
  }, [control, guide])
  useEffect(() => {
    if (!localBackdrop && viewport) {
      control.setPositioner(viewport, positioner.height)
      surface?.paint?.()
    }
  }, [control, viewport])
  useEffect(() => {
    if (p.show ?? p.defaultShow) control.open()
    else if (p.show === false) control.close()
  }, [p.show, control])
  return raw(holder)
}
