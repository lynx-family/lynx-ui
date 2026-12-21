// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { createPresence } from '../presence/index.js'
import {
  attributes,
  flush,
  listen,
  styled,
  variants,
  view,
} from '../shared/elements.js'
import { afterPaint, motion } from '../shared/motion.js'
import { pan } from '../shared/pan.js'

export function createToast(parent, options) {
  const {
    className,
    content,
    duration = 100,
    enterDelayFrames = 16,
    autoCloseDelay = 0,
    draggable = false,
    useDefaultAnimation = true,
    swipeDirection = 'top',
  } = options
  // Transform the wrapper so the card's background and text move together.
  const layer = attributes(view('', content), { flatten: false })
  const element = styled(
    view(className, layer),
    'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none',
  )
  const contentClass = useDefaultAnimation
    ? ''
    : __GetClasses(content).join(' ')
  let inset = 0
  const sign = swipeDirection === 'top' ? -1 : 1
  let timer
  let destroyed = false
  attributes(content, { flatten: false })
  let distance = 0
  let contentTop
  let elementHeight = 0
  let contentHeight = 0
  let measureTimer
  let generation = 0
  let ready
  let started = false
  let enterFrame
  let cancelPaint
  function cancelEntry() {
    if (measureTimer !== undefined) clearTimeout(measureTimer)
    measureTimer = undefined
    cancelPaint?.()
    cancelPaint = undefined
    if (enterFrame !== undefined) cancelAnimationFrame(enterFrame)
    enterFrame = undefined
    ready = undefined
  }
  const slide = motion([0], ([offset]) => {
    styled(
      layer,
      'width:100%;pointer-events:auto;transform:translateY('
        + (offset - (sign < 0 ? Math.min(inset, contentTop ?? inset) : 0))
        + 'px)',
    )
  })
  function start() {
    if (
      !ready || enterFrame !== undefined || !distance
      || contentTop === undefined
    ) return
    const done = ready
    ready = undefined
    slide.set([distance * sign])
    flush()
    cancelPaint = afterPaint(() => {
      cancelPaint = undefined
      started = true
      done()
    })
  }
  const off = listen(layer, 'layoutchange', event => {
    const { height, top = 0 } = event.detail ?? event.params
    contentTop = top
    contentHeight = height
    distance = sign < 0 ? top + height : Math.max(height, elementHeight - top)
    start()
  })
  const presence = createPresence(parent, {
    ...options,
    element,
    duration,
    prepare(transition) {
      const token = ++generation
      if (!useDefaultAnimation) {
        cancelPaint = afterPaint(transition)
        return
      }
      // Match Presence's DelayedEntering phase. Measurement and the frame
      // wait run concurrently, so either can complete first.
      let remaining = enterDelayFrames
      function advance() {
        if (destroyed || generation !== token) return
        if (--remaining > 0) enterFrame = requestAnimationFrame(advance)
        else {
          enterFrame = undefined
          start()
        }
      }
      if (remaining > 0) enterFrame = requestAnimationFrame(advance)
      // Screen-relative overlays include the part of the screen above the host.
      // A missing reply must not leave the toast hidden in the measuring phase.
      function measured(result) {
        if (destroyed || generation !== token || measureTimer === undefined) {
          return
        }
        clearTimeout(measureTimer)
        measureTimer = undefined
        const bounds = result?.code === 0 ? result.data : undefined
        inset = bounds?.top ?? 0
        elementHeight = bounds?.height ?? 0
        if (sign > 0 && contentTop !== undefined) {
          distance = Math.max(contentHeight, elementHeight - contentTop)
        }
        ready = transition
        start()
      }
      measureTimer = setTimeout(() => measured(), 250)
      __InvokeUIMethod(__GetPageElement(), 'boundingClientRect', {
        relativeTo: 'screen',
        androidEnableTransformProps: true,
      }, measured)
    },
    render(phase) {
      if (!useDefaultAnimation) {
        const open = phase === 'entering' || phase === 'entered'
        variants(content, contentClass, { open, closed: !open })
        styled(
          layer,
          'width:100%;pointer-events:' + (open ? 'auto' : 'none')
            + (phase === 'left' ? ';opacity:0' : ''),
        )
        return
      }
      if (phase === 'measuring' || phase === 'left') {
        slide.stop()
        started = false
        styled(layer, 'width:100%;pointer-events:none;opacity:0')
      } else if (started) {
        const open = phase === 'entering' || phase === 'entered'
        const animate = phase === 'entering' || phase === 'leaving'
        slide.set([open ? 0 : distance * sign], animate ? duration : 0)
      }
    },
  })
  function hide() {
    if (timer !== undefined) clearTimeout(timer)
    generation++
    cancelEntry()
    presence.hide()
  }
  function show() {
    if (destroyed) return
    if (timer !== undefined) clearTimeout(timer)
    presence.show()
    if (autoCloseDelay > 0) timer = setTimeout(hide, autoCloseDelay)
  }
  let gesture
  const stop = draggable
    ? pan(content, {
      start() {
        gesture = presence.isOpen() && started ? generation : undefined
      },
      move({ dy }) {
        if (gesture !== generation) return
        slide.set([sign * Math.max(0, dy * sign)])
        flush()
      },
      end({ dy }) {
        if (gesture !== generation) return
        if (dy * sign > 28) hide()
        else {
          slide.set([0], duration)
          flush()
        }
      },
      cancel() {
        if (gesture !== generation) return
        slide.set([0], duration)
        flush()
      },
    })
    : () => {}
  if (options.show) show()
  return {
    element,
    isOpen: presence.isOpen,
    show,
    hide,
    destroy() {
      destroyed = true
      if (timer !== undefined) clearTimeout(timer)
      cancelEntry()
      slide.stop()
      off()
      stop()
      presence.destroy()
    },
  }
}
