// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { listen, styled, view } from '../shared/elements.js'
import {
  jsx,
  one,
  part,
  provide,
  raw,
  useControl,
  useLatest,
  useRef,
  values,
} from '../shared/fixtures/jsx.js'
import { createTooltip } from '../tooltip/index.js'

import { createPopover } from './index.js'

const scope = {}
export function PopoverRoot(p) {
  return provide(scope, { ...p, link: useRef() }, p.children)
}
export const PopoverContent = 'view'
export const PopoverMotionContent = 'view'
export const PopoverPositioner = 'popover-positioner'
export const PopoverArrow = () => null
export const PopoverBackdrop = p =>
  jsx('view', { ...p, className: (p.className ?? '') + ' ui-open' })
function useAnchor(p, tooltip, passive) {
  const owner = scope.current
  const ref = useLatest(owner)
  const children = values(p.children)
  const pos = children.find(item => item.type === PopoverPositioner)
  const trigger = one(
    jsx(
      'view',
      { className: p.className, style: p.style },
      ...children.filter(c => c !== pos),
    ),
    'trigger',
  )
  const content = one(
    pos
      ? jsx(
        'view',
        { className: (pos.props.className ?? '') + ' ui-open' },
        pos.props.children,
      )
      : null,
    'bubble',
  )
  const arrow = part(pos, PopoverArrow)
  const control = useControl(() => {
    if (!pos) {
      return {
        element: trigger,
        destroy: listen(
          trigger,
          'tap',
          () => ref.current.link.current?.toggle(),
        ),
      }
    }
    const anchor = styled(
      view(''),
      'width:fit-content;height:fit-content;overflow:visible',
    )
    const props = {
      trigger,
      content,
      fixed: passive || pos.props.autoAdjust === 'shift',
      show: owner.show ?? owner.defaultShow ?? tooltip,
      position: pos.props.placement?.split('-')[0],
      alignment: pos.props.placement?.split('-')[1],
      gap: pos.props.placementOffset ?? 5,
      arrowClass: arrow?.children?.props?.className,
      arrowSize: arrow?.size?.height ?? 0,
      onOpen: () => {
        ref.current.onOpen?.()
        ref.current.onVisibleChange?.(true)
      },
      onClose: () => {
        ref.current.onClose?.()
        ref.current.onVisibleChange?.(false)
      },
      onOutsideClicked: () => {
        if (!passive) api.hide()
      },
      onTooltipClicked: () => {
        if (!tooltip && !passive) api.hide()
      },
    }
    // Controlled anchors receive their visibility from the page only.
    let api
    api = (tooltip || passive ? createTooltip : createPopover)(anchor, props)
    if (passive) owner.link.current = api
    return {
      ...api,
      element: anchor,
      destroy() {
        if (owner.link.current === api) owner.link.current = null
        api.destroy()
      },
    }
  }, [!!pos])
  if (pos) {
    control.update({
      position: pos.props.placement?.split('-')[0],
      alignment: pos.props.placement?.split('-')[1],
      gap: pos.props.placementOffset ?? 5,
      ...(owner.show === undefined ? {} : { show: owner.show }),
    })
  }
  return raw(control.element)
}
export const PopoverAnchor = p => useAnchor(p, false, true)
export const PopoverTrigger = p => useAnchor(p, false, false)
export const TooltipTrigger = p => useAnchor(p, true, false)
