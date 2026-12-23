// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  append,
  attributes,
  detail,
  flush,
  listen,
  measure,
  styled,
  view,
} from './elements.js'
import { motion, spring } from './motion.js'
import { createPortal } from '../portal/index.js'

function position(anchor, size, side, gap, fraction) {
  const { left, top, width, height } = anchor
  const centerX = left + (width - size.width) * fraction
  const centerY = top + (height - size.height) * fraction
  switch (side) {
    case 'top':
      return [centerX, top - size.height - gap]
    case 'left':
      return [left - size.width - gap, centerY]
    case 'right':
      return [left + width + gap, centerY]
    default:
      return [centerX, top + height + gap]
  }
}

// The aligned edge stays fixed when content is remeasured. A centered
// position can grow by twice the distance to the nearer viewport edge.
function available(start, length, limit, fraction) {
  const fixed = start + fraction * length
  const span = fraction === 0 ? limit - fixed : (fraction === 1
    ? fixed
    : 2 * Math.min(fixed, limit - fixed))
  return Math.max(0, Math.min(limit, span))
}

function paintArrow(arrow, side, size, color) {
  const edges = {
    top: 'left:50%;top:100%',
    right: 'top:50%;right:100%',
    bottom: 'left:50%;bottom:100%',
    left: 'top:50%;left:100%',
  }
  const colors = Object.keys(edges).map(edge =>
    edge === side ? color : 'transparent'
  )
  const margin = side === 'top' || side === 'bottom' ? 'left' : 'top'
  styled(
    arrow,
    'position:absolute;width:0;height:0;' + edges[side] + ';margin-' + margin
      + ':-' + size + 'px;border-style:solid;border-width:' + size
      + 'px;border-color:' + colors.join(' '),
  )
}

export function anchor(parent, options) {
  const page = __GetPageElement()
  const root = attributes(view(''), { flatten: false })
  // Take the arrow out of flow before the first content measurement.
  const arrow = styled(view(options.arrowClass), 'position:absolute')
  const bubble = attributes(view('', arrow), { flatten: false })
  const { portal: portalHost } = options
  const portal = createPortal(bubble, portalHost || root)
  append(parent, root)
  let props = { show: false }
  let bounds, size, timer, origin
  let revision = 0
  let destroyed = false
  let placed = false
  let waitingForLayout = false
  const animation = options.motion && motion([0], ([progress]) => {
    const { target = props.content, initialScale = .8 } = options.motion
    if (!target) return
    __AddInlineStyle(
      target,
      'opacity',
      String(Math.max(0, Math.min(1, progress))),
    )
    __AddInlineStyle(
      target,
      'transform',
      'scale(' + (initialScale + (1 - initialScale) * progress) + ')',
    )
  })

  function cancel() {
    revision++
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
  }
  function styleArrow() {
    const { position: side = 'bottom', arrowSize = 0, arrowColor, arrowClass } =
      props
    __SetClasses(arrow, arrowClass ?? '')
    if (props.arrowClass && side === 'bottom') {
      styled(
        arrow,
        'position:absolute;left:50%;bottom:100%;margin-left:-' + arrowSize
          + 'px;transform:rotate(180deg)',
      )
    } else paintArrow(arrow, side, arrowSize, arrowColor ?? 'transparent')
  }
  // Switching an attached bubble from absolute to fixed while measuring
  // can leave Android with a pending insert into the old render parent.
  function bubbleStyle() {
    return 'position:' + (props.fixed ? 'fixed' : 'absolute')
      + ';top:0;left:0;width:max-content;overflow:visible;'
  }
  function place() {
    if (!props.show || !bounds?.width || !size?.width || !size.height) return
    cancel()
    const {
      position: side = 'bottom',
      gap = 5,
      arrowSize = 0,
      alignment,
      crossAxisOffset = 0,
    } = props
    const vertical = side === 'top' || side === 'bottom'
    const mirror = vertical && props.enableRTL
    const fraction = alignment === 'start' ? 0 : (alignment === 'end' ? 1 : .5)
    const aligned = mirror ? 1 - fraction : fraction
    let [x, y] = position(
      bounds,
      size,
      side,
      gap + arrowSize,
      aligned,
    )
    if (vertical) x += mirror ? -crossAxisOffset : crossAxisOffset
    else y += crossAxisOffset
    let limits = ''
    if (
      props.fixed || props.autoAdjust === 'shift' || props.autoAdjust === 'size'
    ) {
      const screen = LynxRuntime.getSystemInfo()
      if (screen?.pixelRatio) {
        const left = props.fixed ? 0 : origin?.left ?? 0
        const top = props.fixed ? 0 : origin?.top ?? 0
        const width = screen.pixelWidth / screen.pixelRatio
        const height = screen.pixelHeight / screen.pixelRatio
        if (props.autoAdjust === 'size') {
          const maxWidth = available(
            left + x,
            size.width,
            width,
            vertical ? aligned : Number(side === 'left'),
          )
          const maxHeight = available(
            top + y,
            size.height,
            height,
            vertical ? Number(side === 'top') : aligned,
          )
          limits = 'max-width:' + maxWidth + 'px;max-height:' + maxHeight
            + 'px;'
        }
        x = Math.max(-left, Math.min(x, -left + width - size.width))
        y = Math.max(-top, Math.min(y, -top + height - size.height))
      }
    }
    styled(
      bubble,
      bubbleStyle() + limits + 'transform:translate('
        + x + 'px,' + y + 'px)',
    )
    placed = true
    flush()
  }
  // A retained node can reopen without another layoutchange. Bound native retries
  // and reject late callbacks if the trigger changes or the page closes.
  function readMissing(attempt = 0) {
    if (destroyed || !props.show || attempt >= 5) return
    waitingForLayout = false
    const token = ++revision
    timer = setTimeout(() => readMissing(attempt + 1), 250)
    if (!size) {
      measure(bubble, rect => {
        if (token !== revision || size || !rect.width || !rect.height) return
        size = rect
        place()
      })
    }
    if (bounds) return
    if (!props.fixToId) {
      measure(root, rect => {
        if (token !== revision || bounds || !rect.width) return
        origin = rect
        bounds = props.fixed ? rect : { ...rect, left: 0, top: 0 }
        place()
      })
      return
    }
    const target = __QuerySelector(
      page,
      '#' + props.fixToId.replace(/^#/, ''),
      {},
    )
    if (!target) return
    measure(root, rootRect => {
      if (token !== revision) return
      origin = rootRect
      measure(target, rect => {
        if (token !== revision || !rect.width) return
        bounds = props.fixed ? rect : {
          ...rect,
          left: rect.left - origin.left,
          top: rect.top - origin.top,
        }
        place()
      })
    })
  }
  // layoutchange positions are parent-relative. Correct the initial
  // placement with viewport coordinates, including after a scroll.
  function measureOrigin() {
    const current = bounds
    measure(root, rect => {
      if (destroyed || current !== bounds || !props.show || !rect.width) return
      origin = rect
      place()
    })
  }
  function refreshTrigger() {
    // The first trigger layout can precede its ancestors. Keep the scheduled
    // viewport read even if scroll events arrive before the page settles.
    if (waitingForLayout) return
    cancel()
    bounds = null
    readMissing()
  }
  const off = [
    listen(root, 'layoutchange', event => {
      if (props.fixToId || !detail(event).width) return
      if (props.fixed) {
        if (props.show) refreshTrigger()
        return
      }
      origin = detail(event)
      bounds = { ...origin, top: 0, left: 0 }
      place()
      if (
        props.show
        && (props.autoAdjust === 'shift' || props.autoAdjust === 'size')
      ) measureOrigin()
    }),
    listen(bubble, 'layoutchange', event => {
      if (!props.show) return
      const next = detail(event)
      if (!next.width || !next.height) return
      if (next.width === size?.width && next.height === size?.height) return
      size = next
      place()
    }),
    listen(page, 'tap', event => {
      if (!placed) return
      const uid = event.target?.uid
      if (!Number.isFinite(uid)) {
        const { x, y } = detail(event)
        if (!Number.isFinite(x) || !Number.isFinite(y)) return
        const token = revision
        measure(bubble, rect => {
          if (token !== revision || !placed) return
          if (
            x >= rect.left && x <= rect.left + rect.width && y >= rect.top
            && y <= rect.top + rect.height
          ) props.onTooltipClicked?.()
          else props.onOutsideClicked?.()
        })
        return
      }
      let node = __GetElementByUniqueID(uid)
      while (node) {
        const id = __GetElementUniqueID(node)
        if (id === __GetElementUniqueID(bubble)) {
          return props.onTooltipClicked?.()
        }
        if (
          id === __GetElementUniqueID(root)
          || (props.trigger && id === __GetElementUniqueID(props.trigger))
          || (props.fixToId
            && __GetID(node) === props.fixToId.replace(/^#/, ''))
        ) return
        node = __GetParent(node)
      }
      props.onOutsideClicked?.()
    }, { capture: true }),
  ]
  function update(changes, reset = false) {
    if (destroyed) return
    const prev = props
    props = { ...props, ...changes }
    if (portalHost) props.fixed = true
    if (changes.placement) {
      const [side, alignment] = changes.placement.split('-')
      props.position = side
      props.alignment = alignment
    }
    styleArrow()
    // A distinct anchor participates in layout. Its trigger stays in the
    // caller's tree and only handles the toggle gesture.
    const previous = prev.anchor ?? prev.trigger
    const target = props.anchor ?? props.trigger
    const changed = previous !== target || prev.fixToId !== props.fixToId
    if (prev.fixed !== props.fixed) reset = true
    if (reset) bounds = null
    if (changed) {
      if (previous && !prev.fixToId) __RemoveElement(root, previous)
      if (!props.fixToId) append(root, target)
      styled(
        root,
        props.fixToId
          ? 'position:fixed;top:0;left:0;width:100%;height:0;overflow:visible'
          : 'position:relative;width:fit-content;overflow:visible;flex-shrink:0',
      )
      bounds = null
    }
    if (prev.content !== props.content) {
      if (prev.content) __RemoveElement(bubble, prev.content)
      append(bubble, props.content)
    }
    if (
      props.show === prev.show && !reset && !changed
      && props.content === prev.content
    ) {
      place()
      return
    }
    cancel()
    placed = false
    size = null
    if (props.show) {
      if (props.fixToId || props.fixed) bounds = null
      else if (
        bounds && (props.autoAdjust === 'shift' || props.autoAdjust === 'size')
      ) measureOrigin()
      styled(
        bubble,
        bubbleStyle() + 'visibility:hidden',
      )
      portal.mount()
      if (!prev.show && animation) {
        animation.set(animation.read())
        animation.set([1], 420, t => spring(t * .42, options.motion))
      }
      waitingForLayout = !!portalHost
      timer = setTimeout(readMissing, 32)
    } else if (prev.show) {
      if (animation) {
        animation.set([0], 200, t => t * t, () => {
          if (destroyed || props.show) return
          portal.unmount()
          flush()
        })
      } else portal.unmount()
    }
    flush()
    if (props.show !== prev.show) {
      if (props.show) props.onOpen?.()
      else props.onClose?.()
    }
  }
  update(options)
  return {
    element: root,
    update,
    show: () => update({ show: true }),
    hide: () => update({ show: false }),
    toggle: () => update({ show: !props.show }),
    isOpen: () => !destroyed && props.show,
    remeasure() {
      if (destroyed || !props.show) return
      // Reuse the visible panel while its local trigger scrolls. External
      // anchors must be resolved again because their IDs can be recycled.
      if (portalHost && !props.fixToId) refreshTrigger()
      else update({}, true)
    },
    destroy() {
      if (destroyed) return
      destroyed = true
      animation?.stop()
      cancel()
      off.forEach(stop => stop())
      const target = props.anchor ?? props.trigger
      if (target && !props.fixToId) __RemoveElement(root, target)
      if (props.content) __RemoveElement(bubble, props.content)
      portal.destroy()
      __RemoveElement(parent, root)
      flush()
    },
  }
}
