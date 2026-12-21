// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { attachFooter } from './layout.js'
import { createOverlay } from '../overlay/index.js'
import {
  attributes,
  detail,
  flush,
  listen,
  styled,
  view,
} from '../shared/elements.js'
import { afterPaint, motion, spring } from '../shared/motion.js'
import { clamp, pan } from '../shared/pan.js'

export { createSheetBody } from './layout.js'

// Match the Sheet release policy in useSnapTouches and useSheetGestures.
// A closing fling may select zero. An opening fling can recover below the
// dismissal line. A cancelled touch always returns to an open detent.
function releaseTarget(points, current, velocity, viewport, cancelled) {
  const opening = velocity >= 200
  const closing = velocity <= -200
  const dismiss = Math.max(0, Math.min(...points) - 0.15 * viewport)
  if (!cancelled && !opening && current <= dismiss) return -1
  const travel = opening || closing
    ? velocity * Math.abs(velocity) / (2 * 2000)
    : 0
  const target = clamp(current + travel, 0, Math.max(...points))
  let nearest = -1
  let distance = Infinity
  for (let i = 0; i < points.length; i++) {
    if ((opening || cancelled) && points[i] === 0) continue
    const difference = Math.abs(points[i] - target)
    if (difference < distance) {
      nearest = i
      distance = difference
    }
  }
  return closing && (target < distance || points[nearest] === 0) ? -1 : nearest
}

// The scroll view was disabled when this touch started, so it has no
// native fling to continue once the panel reaches the largest detent.
function scrollMomentum(scrollBy) {
  let frame
  const samples = []
  function stop() {
    samples.length = 0
    if (frame !== undefined) cancelAnimationFrame(frame)
    frame = undefined
  }
  function sample(offset, now) {
    if (!offset) {
      samples.length = 0
      return
    }
    while (samples.length > 0 && now - samples[0].time > 90) samples.shift()
    samples.push({ time: now, offset })
  }
  function release() {
    const first = samples[0]
    const last = samples[samples.length - 1]
    stop()
    const start = Date.now()
    if (!first || last.time === first.time || start - last.time > 80) return
    const speed = (last.offset - first.offset) / (last.time - first.time)
    if (Math.abs(speed) < 0.05) return
    // Integrate exponential deceleration over elapsed time so a late
    // frame travels the same distance as several shorter frames.
    const distance = 500 * clamp(speed, -5, 5)
    let sent = 0
    function advance() {
      const decay = Math.exp(-(Date.now() - start) / 500)
      const next = Math.max(-last.offset, distance * (1 - decay))
      const amount = next - sent
      sent = next
      frame = Math.abs(distance * decay) > 1 && next > -last.offset
        ? requestAnimationFrame(advance)
        : undefined
      if (amount) scrollBy(amount)
    }
    frame = requestAnimationFrame(advance)
  }
  return { sample, release, stop }
}

// A scrolled list must not intercept a drag that began on the sheet handle.
// Listen on the native node even when a refresh or bounce wrapper is mounted.
function bindScroll(content, scroll, horizontal) {
  const node = scroll.scrollElement ?? scroll.element
  const list = __GetTag(node) === 'list'
  const original = {
    'enable-scroll': __GetAttributeByName(node, 'enable-scroll') ?? true,
    'block-native-event': __GetAttributeByName(node, 'block-native-event')
      ?? false,
    'user-interaction-enabled': list
      ? __GetAttributeByName(node, 'user-interaction-enabled') ?? true
      : undefined,
  }
  let fromScroll = true
  let enabled
  let offset = 0
  const off = [
    listen(content, 'touchstart', () => {
      fromScroll = false
    }, { capture: true }),
    listen(node, 'touchstart', () => {
      fromScroll = true
    }),
    listen(node, 'scroll', event => {
      const data = detail(event)
      offset = (horizontal ? data.scrollLeft : data.scrollTop) ?? 0
    }),
    listen(node, 'scrolltoupper', () => {
      offset = 0
    }),
  ]
  return {
    offset: () => fromScroll ? offset : 0,
    by: amount =>
      __InvokeUIMethod(node, 'scrollBy', { offset: amount }, () => {}),
    enable(active) {
      if (active === enabled) return
      enabled = active
      // Retain the scroll axis. A recycled list cell may disappear under
      // the finger, so keep the active touch on the sheet during handoff.
      attributes(
        node,
        active ? original : {
          'enable-scroll': false,
          'block-native-event': true,
          'user-interaction-enabled': list ? false : undefined,
        },
      )
    },
    destroy() {
      off.forEach(remove => remove())
      if (enabled === false) attributes(node, original)
    },
  }
}

export function createSheet(parent, options) {
  const {
    content,
    contentClass,
    snapPoints = ['50%'],
    initialSnap = 0,
    duration = 420,
  } = options
  const info = LynxRuntime.getSystemInfo()
  let side = options.side ?? 'bottom'
  if (side === 'start') side = options.enableRTL ? 'right' : 'left'
  if (side === 'end') side = options.enableRTL ? 'left' : 'right'
  const horizontal = side === 'left' || side === 'right'
  const nested = options.scroll
    && bindScroll(content, options.scroll, horizontal)
  const scrollOffset = options.scrollOffset ?? nested?.offset
  const scrollBy = options.scrollBy ?? nested?.by
  const sign = side === 'top' || side === 'left' ? -1 : 1
  const axis = horizontal ? 'width' : 'height'
  const pixels = horizontal ? info?.pixelWidth : info?.pixelHeight
  let viewport = options.viewportSize
    ?? (info?.pixelRatio > 0 ? pixels / info.pixelRatio : 0)
  const movement = point => sign * (horizontal ? point.dx : point.dy)
  function sizeAt(i) {
    const point = snapPoints[i]
    return viewport && typeof point === 'string' && point.endsWith('%')
      ? viewport * Number.parseFloat(point) / 100
      : point
  }
  let index = initialSnap
  let openingIndex
  let destroyed = false
  let measured = 0
  let fitSize = 0
  function extentAt(i) {
    const size = sizeAt(i)
    if (size === 'fit') return fitSize
    return typeof size === 'number' ? size : measured
  }
  function largestExtent() {
    return snapPoints.reduce((max, _, i) => Math.max(max, extentAt(i)), 0)
  }
  // Move a single native container. On iOS painting the rounded surface
  // directly on the translating layer can leave it trailing its children.
  const surface = attributes(view(contentClass, content), { flatten: false })
  const footer = options.footer && attachFooter(
    surface,
    options.footer,
    options.onFooterHeightChange,
  )
  const fixed = horizontal ? 'top:0;height:100%' : 'left:0;width:100%'
  const transform = horizontal ? 'translateX' : 'translateY'
  const panel = attributes(view('', surface), { flatten: false })
  // A backdrop outside the positioner covers the entire window, even if
  // the sheet is constrained to a single pane.
  const positioned = options.positionerStyle
    ? styled(view('', panel), 'position:absolute;' + options.positionerStyle)
    : panel
  // Android handles release in the native scroller. A second deceleration
  // would consume the next downward drag before it can reach the panel.
  const momentum = scrollBy && info?.platform !== 'Android'
    ? scrollMomentum(scrollBy)
    : undefined
  let manualScroll = 0
  let dragging = false
  let snapping = false
  let revision = 0
  let entering = false
  let cancelEntry
  let setBackdropOpacity
  let surfaceStyle = options.surfaceStyle ?? ''
  const slide = motion([1], ([offset]) => paint(offset))
  function paint(offset) {
    // Both layers follow the same progress on entry, exit and drag.
    const size = sizeAt(index)
    const extent = extentAt(index)
    const largest = largestExtent()
    const visible = extent * (1 - offset)
    setBackdropOpacity?.(clamp(largest ? visible / largest : 1 - offset, 0, 1))
    footer?.position(visible)
    if (options.body) {
      const insets = typeof options.surfaceInsets === 'function'
        ? options.surfaceInsets()
        : options.surfaceInsets
      options.body.update(side, visible, extent, viewport, insets)
    }
    options.onVisibleSize?.(visible, extent, viewport)
    const enabled = visible >= largest - 0.5 && !dragging
    nested?.enable(enabled)
    options.onScrollEnabled?.(enabled)
    // Keep the outer edge covered while dragging beyond a small detent or
    // snapping down to it. Translate a full-size layer until it fits again.
    const extended = offset < 0 && largest > extent
    const fit = size === 'fit' && !extended
    const length = extended ? largest : size
    const translate = typeof length === 'number'
      ? sign * (length - visible) + 'px'
      : sign * offset * 100 + '%'
    const dimension = fit ? 'max-content' : (typeof length === 'number'
      ? length + 'px'
      : length)
    styled(
      surface,
      (horizontal ? 'height:100%' : 'width:100%')
        + (fit ? '' : ';' + axis + ':100%') + ';' + surfaceStyle,
    )
    styled(
      panel,
      'position:absolute;' + fixed + ';' + side + ':0;' + axis + ':' + dimension
        + ';transform:' + transform + '(' + translate + ')',
    )
  }
  function settle(offset, snap = false, complete = undefined) {
    // Entry/exit use the presence spring. Moving between detents uses the
    // more heavily damped snap spring and may outlast the presence phase.
    const config = snap ? options.snapAnimation : undefined
    if (snap && config?.type === 'tween') {
      slide.set(
        [offset],
        duration ? config.duration ?? 400 : 0,
        config.ease,
        complete,
      )
      return
    }
    const transition = snap
      ? { stiffness: 200, damping: 60, ...config }
      : undefined
    // At 200/60 the residual displacement is below 0.25px for a 1,000px
    // sheet after 2.4s. A zero-duration sheet must still update immediately.
    const time = snap && duration ? 2400 : duration
    slide.set(
      [offset],
      time,
      t => spring(t * time / 1000, transition),
      complete,
    )
  }
  const sheet = createOverlay(parent, {
    ...options,
    duration,
    content: positioned,
    // Commit the starting position and transparent backdrop together before
    // starting the spring. A quick dismissal cancels the pending frame.
    prepare: options.prepare ?? (duration > 0
      ? transition => {
        cancelEntry = afterPaint(() => {
          cancelEntry = undefined
          transition()
        })
      }
      : undefined),
    render(phase, open, setOpacity) {
      cancelEntry?.()
      cancelEntry = undefined
      setBackdropOpacity = setOpacity
      if (phase === 'leaving' || phase === 'left') {
        momentum?.stop()
        manualScroll = 0
        revision++
        dragging = snapping = entering = false
      }
      if (phase === 'measuring') {
        revision++
        index = openingIndex ?? initialSnap
        openingIndex = undefined
        entering = true
      }
      const token = revision
      options.onPresenceChange?.(
        phase === 'left' ? 'exited' : (phase === 'leaving' ? 'exiting' : phase),
      )
      if (revision !== token) return
      if (open && (dragging || snapping || !entering)) return
      if (phase === 'entering' || phase === 'leaving') settle(open ? 0 : 1)
      else if (phase !== 'measuring' || slide.read()[0] === 1) {
        slide.set([open ? 0 : 1])
        if (phase === 'entered') {
          entering = false
          completeSnap()
        }
      }
    },
  })
  const off = listen(panel, 'layoutchange', event => {
    measured = detail(event)[axis]
    if (snapPoints[index] === 'fit' && slide.read()[0] >= 0) {
      measureFit(measured)
    }
  })
  // The panel takes the selected percentage at expanded detents. Cache the
  // intrinsic size separately so a return to fit can start at the old edge.
  function measureFit(value) {
    if (!(value > 0) || value === fitSize) return
    fitSize = value
    if (sheet.isOpen()) {
      paint(slide.read()[0])
      flush()
    }
  }
  const offContent = snapPoints.includes('fit') && snapPoints.length > 1
    ? listen(content, 'layoutchange', event => {
      if (snapPoints[index] !== 'fit') measureFit(detail(event)[axis])
    })
    : undefined
  // A host can embed Lynx below a navigation bar. Use the actual
  // overlay dimensions once available, unless a pane supplied its size.
  const offViewport = listen(sheet.element, 'layoutchange', event => {
    const length = detail(event)[axis]
    if (options.viewportSize != null || !(length > 0) || viewport === length) {
      return
    }
    viewport = length
    paint(slide.read()[0])
    flush()
  })
  function notifySnap(animated) {
    options.onSnapStart?.(index, extentAt(index), animated)
  }
  function completeSnap() {
    snapping = false
    options.onSnapChange?.(index, extentAt(index))
  }
  function snapTo(next, { animate = true } = {}) {
    if (destroyed || !Number.isFinite(next)) return
    momentum?.stop()
    moveTo(next, animate)
  }
  function moveTo(next, animate) {
    const token = ++revision
    const previous = extentAt(index)
    index = clamp(Math.trunc(next), 0, snapPoints.length - 1)
    if (!sheet.isOpen()) {
      if (index !== initialSnap) notifySnap(animate)
      if (token === revision) {
        openingIndex = index
        sheet.show()
      }
      return
    }
    entering = false
    dragging = false
    manualScroll = 0
    snapping = true
    notifySnap(animate)
    if (token !== revision) return
    // Keep the visible edge continuous when switching detents.
    const size = extentAt(index)
    const visible = (1 - slide.read()[0]) * previous
    if (animate && size > 0 && duration && Math.abs(visible - size) > 0.01) {
      slide.set([1 - visible / size])
      settle(0, true, completeSnap)
    } else slide.set([0], 0, undefined, completeSnap)
    flush()
  }
  let mainAxis
  let lastDistance
  let scrollStart
  let sampleTime
  let velocity
  function finishDrag(cancelled) {
    if (!dragging || !sheet.isOpen()) return
    dragging = false
    manualScroll = 0
    const current = extentAt(index) * (1 - slide.read()[0])
    const speed = cancelled || Date.now() - sampleTime > 80 ? 0 : velocity
    const target = releaseTarget(
      snapPoints.map((_, i) => extentAt(i)),
      current,
      speed,
      viewport,
      cancelled,
    )
    if (target < 0) sheet.hide()
    else {
      if (cancelled) momentum?.stop()
      else momentum?.release()
      moveTo(target, true)
    }
  }
  const stop = pan(panel, {
    start() {
      momentum?.stop()
      mainAxis = undefined
      lastDistance = 0
      scrollStart = Math.max(0, scrollOffset?.() ?? 0)
      sampleTime = Date.now()
      velocity = 0
    },
    move(point) {
      if (!sheet.isOpen()) return
      const distance = movement(point)
      if (mainAxis === undefined) {
        const cross = horizontal ? point.dy : point.dx
        if (Math.max(Math.abs(cross), Math.abs(distance)) < 3) return
        mainAxis = Math.abs(distance) >= Math.abs(cross)
      }
      if (!mainAxis) return
      const extent = extentAt(index)
      if (!(extent > 0)) return
      const largest = largestExtent()
      const current = extent * (1 - slide.read()[0])
      let delta = lastDistance - distance
      lastDistance = distance
      if (!dragging) {
        const scroll = Math.max(0, scrollOffset?.() ?? 0)
        if (scroll > 0) {
          scrollStart = scroll
          return
        }
        if (scrollStart > 0) delta = Math.min(0, delta + scrollStart)
        if (!delta || (scrollBy && current >= largest && delta > 0)) {
          scrollStart = 0
          return
        }
        revision++
        snapping = entering = false
        dragging = true
        slide.stop()
        options.onDragStart?.()
        if (!dragging) return
      }
      // Keep native scrolling disabled for the rest of this touch. Account
      // for pending scrollBy commands even before their scroll events arrive.
      const desired = current + delta + manualScroll
      const visible = clamp(desired, 0, largest)
      if (scrollBy) {
        const before = manualScroll
        manualScroll = Math.max(0, desired - largest)
        const amount = manualScroll - before
        if (Math.abs(amount) > 1e-6) scrollBy(amount)
      }
      const now = Date.now()
      momentum?.sample(manualScroll, now)
      if (now > sampleTime) {
        velocity = 1000 * (visible - current) / (now - sampleTime)
      }
      sampleTime = now
      slide.set([1 - visible / extent])
      flush()
    },
    end: () => finishDrag(false),
    cancel: () => finishDrag(true),
  })
  return {
    ...sheet,
    setPositioner(style, size) {
      if (positioned === panel) return
      styled(positioned, 'position:absolute;' + style)
      if (size != null) viewport = size
      paint(slide.read()[0])
      if (sheet.isOpen()) flush()
    },
    setSurfaceStyle(style) {
      surfaceStyle = style
      paint(slide.read()[0])
      if (sheet.isOpen()) flush()
    },
    snapTo,
    open: sheet.show,
    close: sheet.hide,
    destroy() {
      if (destroyed) return
      destroyed = true
      momentum?.stop()
      offViewport()
      offContent?.()
      cancelEntry?.()
      slide.stop()
      off()
      stop()
      revision++
      nested?.destroy()
      footer?.destroy()
      sheet.destroy()
      __RemoveElement(surface, content)
    },
  }
}
