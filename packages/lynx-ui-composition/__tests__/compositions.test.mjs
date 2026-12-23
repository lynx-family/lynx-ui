// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

// cspell:words headeroffset headerreleased offsetchange scrolltoloweredge
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, globSync, readFileSync, readdirSync } from 'node:fs'
import process from 'node:process'

import { beforeAll, test } from 'vitest'

import { runtime } from './runtime.mjs'

beforeAll(() => {
  execFileSync(process.execPath, ['build.mjs'], {
    cwd: new URL('../', import.meta.url),
  })
})

const packages = readdirSync(new URL('../../', import.meta.url)).filter(name =>
  name.startsWith('lynx-ui-')
  && !['lynx-ui-common', 'lynx-ui-composition'].includes(name)
)

for (const pkg of packages) {
  const name = pkg.slice('lynx-ui-'.length)
  test(
    name + ' loads independently and renders its example on the main thread',
    () => {
      const { api } = runtime(name)
      assert.ok(Object.keys(api).some(key => key.startsWith('create')))
      const page = runtime()
      page.example(name)
      page.tick()
    },
  )
}

test('controlled and uncontrolled checkboxes keep separate state', () => {
  const { api, fire, node } = runtime('checkbox', 'switch')
  api.__CreatePage()
  const changes = []
  const first = api.createCheckbox({
    checked: true,
    mark: node('mark'),
    onChange: next => changes.push(next),
  })
  const other = api.createCheckbox({ defaultChecked: true })
  const disabled = api.createSwitch({ disabled: true })
  for (const control of [first, other, disabled]) fire(control.element, 'tap')
  assert.deepEqual(changes, [false])
  assert.equal(first.isChecked(), true)
  assert.equal(other.isChecked(), false)
  assert.equal(disabled.isChecked(), false)
  first.setChecked(false)
  assert.doesNotMatch(first.element.classes, /ui-checked/)
  first.destroy()
  fire(first.element, 'tap')
  assert.deepEqual(changes, [false])
})

test('a portal owns only attachment and keeps its original destination', () => {
  const { api, node, flushes } = runtime('portal')
  const page = api.__CreatePage()
  const host = node('host')
  api.__AppendElement(page, host)
  const panel = node('panel')
  api.__SetInlineStyles(panel, 'position:fixed;z-index:2')
  const portal = api.createPortal(panel)
  const other = api.createPortal(node('other'), host)
  assert.equal(portal.isMounted(), false)
  portal.mount()
  other.mount()
  portal.mount()
  assert.deepEqual(page.children, [host, panel])
  assert.deepEqual(host.children, [other.element])
  assert.equal(portal.isMounted(), true)
  portal.unmount()
  portal.unmount()
  assert.equal(panel.parent, null)
  const nextPage = api.__CreatePage()
  portal.mount()
  assert.equal(panel.parent, page)
  portal.destroy()
  portal.destroy()
  portal.mount()
  assert.equal(portal.isMounted(), false)
  assert.deepEqual(page.children, [host])
  assert.deepEqual(nextPage.children, [])
  assert.equal(panel.style, 'position:fixed;z-index:2')
  other.destroy()
  assert.deepEqual(host.children, [])
  assert.equal(flushes.length, 0)
})

test('the portal example keeps the trigger local and reopens on the page', () => {
  const { page, click, destroy } = fixture('portal')
  const [root, dialog] = page.children
  assert.ok(dialog)
  click('Proceed')
  assert.deepEqual(page.children, [root])
  click('Show Dialog')
  assert.deepEqual(page.children, [root, dialog])
  destroy()
  assert.equal(dialog.parent, null)
})

test('overlay presence respects the portal host during exit and force mount', () => {
  const { api, node, tick, jobs } = runtime('overlay')
  const page = api.__CreatePage()
  const local = node('local')
  const host = node('host')
  api.__AppendElement(page, local)
  api.__AppendElement(page, host)
  const overlay = api.createOverlay(local, {
    content: node('content'),
    portal: host,
    duration: 100,
    forceMount: true,
  })
  assert.deepEqual(local.children, [])
  assert.deepEqual(host.children, [overlay.element])
  overlay.show()
  overlay.update(false, false)
  assert.equal(overlay.element.parent, host)
  tick(100)
  assert.equal(overlay.element.parent, null)
  overlay.show()
  overlay.hide()
  overlay.destroy()
  assert.deepEqual(host.children, [])
  assert.equal(jobs.size, 0)
})

test('presence ignores stale preparation, interrupted exits and post-destroy work', () => {
  const { api, node, tick, jobs } = runtime('presence')
  const page = api.__CreatePage()
  const ready = []
  const events = []
  const control = api.createPresence(page, {
    element: node('layer'),
    duration: 100,
    prepare: fn => ready.push(fn),
    render: phase => events.push(phase),
  })
  control.show()
  control.hide()
  ready[0]()
  assert.equal(control.getPhase(), 'leaving')
  assert.equal(control.isMounted(), true)
  control.show()
  ready[1]()
  tick()
  assert.equal(control.getPhase(), 'entered')
  assert.equal(page.children.length, 1)
  control.update(false, true)
  tick()
  assert.equal(control.isMounted(), true)
  assert.equal(control.isOpen(), false)
  control.update(false, false)
  assert.equal(page.children.length, 0)
  control.show()
  control.destroy()
  ready[2]()
  assert.equal(page.children.length, 0)
  assert.equal(jobs.size, 0)
  assert.equal(events.filter(phase => phase === 'entered').length, 1)
})

test('tooltip places once sized, reopens and drops a delayed native measurement', () => {
  const { api, fire, node, jobs, tick, calls } = runtime('tooltip')
  const page = api.__CreatePage()
  const trigger = node('button')
  const tip = api.createTooltip(page, { trigger, content: node('content') })
  const root = tip.element
  const bubble = root.children[1]
  fire(bubble, 'layoutchange', { width: 80, height: 24 })
  assert.match(bubble.style, /hidden/)
  fire(root, 'layoutchange', { width: 120, height: 40 })
  assert.match(bubble.style, /translate\(20px,50px\)/)
  assert.equal(jobs.size, 0)
  tip.update({ position: 'top', gap: 8 })
  assert.match(bubble.style, /translate\(20px,-37px\)/)
  tip.hide()
  tip.show()
  tick()
  assert.equal(calls.length, 1)
  tip.hide()
  calls[0].reply({ code: 0, data: { width: 100, height: 100 } })
  assert.equal(root.children.length, 1)
  tip.destroy()
  tip.show()
  assert.equal(page.events.get('tap').size, 0)
  assert.equal(page.children.length, 0)
  assert.equal(jobs.size, 0)
})

test('late slider bounds belong to the touch that requested them', () => {
  const { api, fire, calls } = runtime('slider')
  api.__CreatePage()
  const values = []
  const control = api.createSlider({
    enableRTL: true,
    step: 0.25,
    onValueCommit: value => values.push(value),
  })
  for (const x of [10, 81]) {
    fire(control.element, 'touchstart', { x, y: 5 })
    fire(control.element, 'touchend', { x, y: 5 })
  }
  const result = { code: 0, data: { width: 100, left: 0 } }
  calls[1].reply(result)
  calls[0].reply(result)
  assert.deepEqual(values, [0.25])
})

test('refresh supersedes pending pagination and rejects duplicate completions', () => {
  const { api, node } = runtime('feed-list')
  api.__CreatePage()
  const requests = []
  const request = done => requests.push(done)
  const feed = api.createFeedList({
    data: ['first'],
    onRefresh: request,
    onLoadMore: request,
    renderItem: node,
  })
  const list = feed.element.children[1]
  feed.loadMore()
  feed.loadMore()
  feed.refresh()
  assert.equal(requests.length, 2)
  requests[0](['late'])
  requests[1](['new'], false)
  requests[1](['duplicate'])
  list.render(list, list.id, 0, 1)
  assert.equal(list.children[0].children[0].tag, 'new')
  feed.loadMore()
  assert.equal(requests.length, 2)
  feed.destroy()
  feed.refresh()
  assert.equal(requests.length, 2)
})

test('destroying deferred content cancels the pending frame', () => {
  const { api, node, tick, jobs } = runtime('deferred-component')
  const page = api.__CreatePage()
  const control = api.createDeferredComponent(page, {
    delayFrames: 2,
    placeholder: node('placeholder'),
    render: () => assert.fail('late render'),
  })
  tick()
  control.destroy()
  tick()
  assert.equal(jobs.size, 0)
  assert.equal(page.children.length, 0)
})

test('external tooltip anchors remain owned by the page', () => {
  const { api, node, jobs, tick, calls, fire } = runtime('tooltip')
  const page = api.__CreatePage()
  const trigger = node('external')
  trigger.domId = 'delivery'
  api.__AppendElement(page, trigger)
  const tip = api.createTooltip(page, {
    fixToId: '#delivery',
    content: node('label'),
  })
  const bubble = tip.element.children[0]
  fire(bubble, 'layoutchange', { width: 40, height: 16 })
  tick()
  calls[0].reply({ code: 0, data: { left: 6, top: 10 } })
  calls[1].reply({
    code: 0,
    data: { left: 26, top: 52, width: 60, height: 24 },
  })
  assert.match(bubble.style, /translate\(30px,76px\)/)
  tip.remeasure()
  tick()
  tip.destroy()
  calls[3].reply({ code: 0, data: { left: 0, top: 0 } })
  assert.equal(calls.length, 4)
  assert.equal(jobs.size, 0)
  assert.deepEqual(page.children, [trigger])
})

test('destroying a toast clears both presence and auto-close timers', () => {
  const { api, node, jobs, calls, fire } = runtime('toast')
  const page = api.__CreatePage()
  const toast = api.createToast(page, {
    content: node('message'),
    autoCloseDelay: 2000,
  })
  toast.show()
  fire(toast.element.children[0], 'layoutchange', { top: 96, height: 64 })
  calls[0].reply({ code: 0, data: { top: 64 } })
  toast.show()
  assert.equal(jobs.size, 2)
  toast.destroy()
  toast.show()
  assert.equal(jobs.size, 0)
  assert.equal(page.children.length, 0)
})

test('a canceled drag does not reorder the next sort', () => {
  const { api, node, fire } = runtime('sortable')
  api.__CreatePage()
  const list = api.createSortable({
    data: ['a', 'b', 'c'],
    itemHeight: 50,
    renderItem: item => ({ element: node(item) }),
  })
  const row = list.element.children[0]
  for (const end of ['touchcancel', 'touchend']) {
    fire(row, 'touchstart', { x: 1, y: 1 })
    fire(row, 'touchmove', { x: 1, y: 90 })
    fire(row, end)
    assert.deepEqual(
      [...list.getItems()],
      end === 'touchcancel' ? ['a', 'b', 'c'] : ['b', 'c', 'a'],
    )
  }
})

test('a popover updates trigger listeners and releases page capture', () => {
  const { api, node, fire } = runtime('popover')
  const page = api.__CreatePage()
  const previous = node('previous')
  const trigger = node('trigger')
  const popover = api.createPopover(page, {
    trigger: previous,
    content: node('content'),
  })
  popover.update({ trigger })
  fire(previous, 'tap')
  assert.equal(popover.isOpen(), false)
  fire(trigger, 'tap')
  assert.equal(popover.isOpen(), true)
  popover.destroy()
  popover.update({ trigger: previous })
  assert.equal(page.events.get('tap').size, 0)
  assert.equal(previous.events.get('tap').size, 0)
  assert.equal(trigger.events.get('tap').size, 0)
})

test('pagination can mount the same loading footer on successive pages', () => {
  const { api, node } = runtime('feed-list')
  api.__CreatePage()
  const footer = node('loading')
  const requests = []
  const feed = api.createFeedList({
    data: ['first'],
    loadingFooter: footer,
    onLoadMore: done => requests.push(done),
    renderItem: node,
  })
  const list = feed.element.children[1]
  feed.loadMore()
  list.render(list, list.id, 1, 1)
  requests[0](['second'])
  feed.loadMore()
  list.render(list, list.id, 2, 2)
  assert.equal(footer.parent.parent, list)
  requests[1]([], false)
  assert.equal(footer.parent, null)
})

test('sheet resolves percentage snap points against the device screen', () => {
  const { api, node } = runtime('sheet')
  api.lynx = { SystemInfo: { pixelRatio: 3, pixelHeight: 2400 } }
  const page = api.__CreatePage()
  const sheet = api.createSheet(page, {
    content: node('content'),
    snapPoints: ['50%', 540],
  })
  sheet.open()
  const panel = sheet.element.children[1]
  assert.match(panel.style, /height:400px/)
  sheet.snapTo(1)
  assert.match(panel.style, /height:540px/)
  sheet.destroy()
})

test('a fling includes cards already traversed before release and clamps at the end', () => {
  const { api, node, fire } = runtime('swiper')
  api.__CreatePage()
  let time = 0
  api.Date = { now: () => time }
  const swiper = api.createSwiper({
    data: ['a', 'b', 'c', 'd', 'e'],
    renderItem: node,
    initialIndex: 2,
    itemWidth: 250,
    spaceBetween: 16,
  })
  function swipe(distance, duration) {
    fire(swiper.element, 'touchstart', { x: 0, y: 0 })
    for (let i = 1; i <= 3; i++) {
      time += duration / 3
      fire(swiper.element, 'touchmove', { x: distance * i / 3, y: 0 })
    }
    fire(swiper.element, 'touchend', { x: distance, y: 0 })
  }
  swipe(-275, 360)
  assert.equal(swiper.getIndex(), 4)
  swipe(-100, 200)
  assert.equal(swiper.getIndex(), 4)
  swipe(275, 360)
  assert.equal(swiper.getIndex(), 2)
  swipe(160, 900)
  assert.equal(swiper.getIndex(), 1)
  swipe(-80, 900)
  assert.equal(swiper.getIndex(), 1)
})

test('tabs center the selected native item, including a repeated tap after scrolling', () => {
  const { api, node, calls } = runtime('tab-group')
  api.__CreatePage()
  const changes = []
  const group = api.createTabGroup({
    data: ['a', 'b', 'c'],
    renderItem: node,
    onTabChanged: i => changes.push(i),
  })
  group.select(2)
  group.select(2)
  group.select(4)
  assert.deepEqual(changes, [2])
  assert.equal(calls.length, 2)
  for (const call of calls) {
    assert.equal(call.name, 'scrollIntoView')
    assert.equal(call.el.children[0].tag, 'c')
    assert.equal(call.params.scrollIntoViewOptions.inline, 'center')
  }
})

test('the basic popover stays open on outside taps unless a handler closes it', () => {
  const { api, node, fire } = runtime('popover')
  const page = api.__CreatePage()
  const popover = api.createPopover(page, {
    trigger: node('button'),
    content: node('menu'),
    defaultShow: true,
  })
  const root = popover.element
  fire(root, 'layoutchange', { width: 60, height: 40 })
  fire(root.children[1], 'layoutchange', { width: 90, height: 60 })
  fire(page, 'tap')
  assert.equal(popover.isOpen(), true)
  popover.update({ onOutsideClicked: popover.hide })
  fire(page, 'tap')
  assert.equal(popover.isOpen(), false)
})

test('toast duration ends the slide without dismissing a controlled toast', () => {
  const { api, node, tick, jobs, calls, fire } = runtime('toast')
  const page = api.__CreatePage()
  const toast = api.createToast(page, {
    content: node('message'),
    duration: 200,
  })
  toast.show()
  fire(toast.element.children[0], 'layoutchange', { top: 96, height: 64 })
  calls[0].reply({ code: 0, data: { top: 64 } })
  for (let frame = 0; frame < 15; frame++) tick()
  assert.match(toast.element.children[0].style, /opacity:0/)
  tick()
  assert.match(toast.element.children[0].style, /translateY\(-224px\)/)
  tick()
  tick()
  tick()
  assert.equal(toast.isOpen(), true)
  assert.equal(jobs.size, 0)
  toast.hide()
  tick()
  assert.equal(page.children.length, 0)
})

test('lazy visibility decisions cross threads and a late response cannot remount a destroyed view', () => {
  const { api, calls, messages, tick, node, fire } = runtime('lazy-component')
  const page = api.__CreatePage()
  const lazy = api.createLazyComponent({
    render: () => node('cells'),
    unmountOnExit: true,
  })
  function measure(top) {
    tick(16)
    const box = { top: 0, left: 0, width: 120, height: 80 }
    calls.shift().reply({ code: 0, data: box })
    calls.shift().reply({ code: 0, data: { ...box, top } })
    tick(16)
  }
  measure(10)
  assert.deepEqual(messages.map(x => x.type), [
    'lynx-ui.mount-ready',
    'lynx-ui.mount',
    'lynx-ui.commit',
  ])
  assert.equal(lazy.isMounted(), false)
  tick(16)
  assert.equal(lazy.isMounted(), true)
  fire(page, 'scroll')
  measure(120)
  tick(16)
  assert.equal(lazy.isMounted(), false)
  fire(page, 'scroll')
  measure(0)
  lazy.destroy()
  tick(16)
  assert.equal(lazy.isMounted(), false)
})

test('deferred mounts wait for layout and a background response, immediate content skips both', () => {
  const { api, tick, node, calls, messages } = runtime('deferred-component')
  const page = api.__CreatePage()
  const show = delayFrames =>
    api.createDeferredComponent(page, {
      delayFrames,
      render: () => node('content'),
    })
  const now = show(0)
  assert.equal(now.isPending(), false)
  assert.deepEqual(messages.map(x => x.type), ['lynx-ui.mount-ready'])
  now.destroy()
  const later = show(2)
  tick(16)
  calls[0].reply({ code: 0, data: { width: 240, height: 100 } })
  tick(16)
  tick(16)
  assert.equal(later.isPending(), true)
  assert.equal(messages[2].data.nextFrame, true)
  tick(16)
  tick(16)
  tick(16)
  assert.equal(page.children.length, 1)
  assert.equal(later.isPending(), false)
  later.destroy()
  assert.equal(page.children.length, 0)
})

test('a drag follows page coordinates independently of its moving local origin', () => {
  const { api, fire } = runtime('draggable')
  api.__CreatePage()
  const drag = api.createDraggable({ resetOnEnd: true })
  const move = (type, x, y) =>
    fire(drag.element, type, { x: 12, y: 26, pageX: x, pageY: y })
  move('touchstart', 41, 66)
  move('touchmove', 101, 27)
  assert.equal(drag.element.style, 'transform:translate(60px,-39px)')
  move('touchmove', 33, 90)
  assert.equal(drag.element.style, 'transform:translate(-8px,24px)')
  move('touchend', 33, 90)
  assert.equal(drag.element.style, 'transform:translate(0px,0px)')
})

test('native list bounces allow pull to refresh and the header always finishes', () => {
  const { api, fire, node, calls } = runtime('feed-list')
  api.__CreatePage()
  const feed = api.createFeedList({
    data: ['a'],
    renderItem: node,
    refreshHeader: node('spinner'),
    onRefresh: done => done(['b']),
  })
  assert.equal(feed.element.children[1].attrs.bounces, true)
  fire(feed.element, 'startrefresh')
  assert.equal(calls.at(-1).name, 'finishRefresh')
})

test('swiper passes the native flag through but ignores a vertical drag', () => {
  const { api, node, fire } = runtime('swiper')
  api.__CreatePage()
  const swiper = api.createSwiper({
    data: [1, 2],
    itemWidth: 100,
    renderItem: node,
    blockNativeEvent: true,
  })
  assert.equal(swiper.element.attrs['block-native-event'], true)
  fire(swiper.element, 'touchstart', { x: 200, y: 0 })
  fire(swiper.element, 'touchmove', { x: 180, y: 200 })
  fire(swiper.element, 'touchend', { x: 100, y: 240 })
  assert.equal(swiper.getIndex(), 0)
})

test('tab indicator stays in its container while sliding between unequal items', () => {
  const { api, node, fire, tick, jobs } = runtime('tab-group')
  let time = 0
  api.Date = { now: () => time }
  api.__CreatePage()
  const indicator = node('indicator')
  const tabs = api.createTabGroup({
    data: ['a', 'b'],
    renderItem: node,
    indicator,
  })
  const bar = indicator.parent
  fire(bar.children[0], 'layoutchange', { width: 100 })
  fire(bar.children[1], 'layoutchange', { width: 140 })
  tick()
  assert.match(indicator.style, /width:100px;transform:translateX\(0px\)/)
  tabs.select(1)
  time = 80
  tick()
  assert.equal(indicator.parent, bar)
  const x = Number(/translateX\(([\d.]+)/.exec(indicator.style)[1])
  assert.ok(x > 0 && x < 100)
  time = 440
  tick()
  assert.match(indicator.style, /width:140px;transform:translateX\(100px\)/)
  tabs.select(0)
  tabs.destroy()
  assert.equal(jobs.size, 0)
})

test('switch uses CSS to animate the native thumb through press and release', () => {
  const { api, fire, node } = runtime('switch')
  api.__CreatePage()
  const thumb = node('thumb')
  const control = api.createSwitch({
    defaultChecked: true,
    thumbClass: 'switch-thumb',
    thumb,
  })
  assert.equal(control.element.children[1], thumb)
  assert.equal(thumb.attrs.flatten, false)
  fire(control.element, 'touchstart')
  assert.equal(thumb.classes, 'switch-thumb ui-active ui-checked')
  fire(control.element, 'touchend')
  assert.equal(thumb.classes, 'switch-thumb ui-checked')
  fire(control.element, 'tap')
  assert.equal(thumb.classes, 'switch-thumb')
  assert.equal(thumb.style, undefined)
})

test('sheet backdrop follows the panel during animation and drag', () => {
  const { api, node, fire, tick, jobs } = runtime('sheet')
  let time = 0
  api.Date = { now: () => time }
  const sheet = api.createSheet(api.__CreatePage(), {
    content: node('body'),
    snapPoints: [400],
  })
  const panel = sheet.element.children[1]
  sheet.open()
  assert.match(sheet.backdrop.style, /opacity:0$/)
  tick()
  tick()
  // Step the frame callback without firing the later presence timeout.
  time = 100
  const [frame, update] = jobs.entries().next().value
  jobs.delete(frame)
  update()
  const opacity = Number(sheet.backdrop.style.split('opacity:')[1])
  const y = Number(/translateY\(([\d.]+)/.exec(panel.style)[1])
  assert.ok(opacity > 0 && opacity < 1)
  assert.ok(Math.abs(opacity + y / 400 - 1) < 0.001)
  time = 430
  tick()
  assert.match(sheet.backdrop.style, /opacity:1$/)
  fire(panel, 'layoutchange', { height: 400 })
  fire(panel, 'touchstart', { x: 10, y: 100 })
  fire(panel, 'touchmove', { x: 10, y: 200 })
  assert.match(sheet.backdrop.style, /opacity:0.75$/)
  sheet.destroy()
  assert.equal(jobs.size, 0)
})

test('closing a toast during its entry delay keeps the content hidden', () => {
  const { api, node, tick, calls, fire, jobs } = runtime('toast')
  const page = api.__CreatePage()
  const toast = api.createToast(page, { content: node('message') })
  toast.show()
  const layer = toast.element.children[0]
  fire(layer, 'layoutchange', { top: 96, height: 64 })
  tick()
  toast.hide()
  calls[0].reply({ code: 0, data: { top: 64 } })
  assert.match(layer.style, /opacity:0/)
  tick()
  assert.equal(page.children.length, 0)
  assert.equal(jobs.size, 0)
})

test('destroy cancels pending native paint callbacks before entry', () => {
  for (const name of ['sheet', 'toast']) {
    const { api, node, tick, calls, fire, jobs } = runtime(name)
    const page = api.__CreatePage()
    const options = { content: node('body'), enterDelayFrames: 0 }
    const surface = name === 'sheet'
      ? api.createSheet(page, options)
      : api.createToast(page, options)
    surface.show()
    if (name === 'toast') {
      fire(surface.element.children[0], 'layoutchange', { top: 96, height: 64 })
      calls[0].reply({ code: 0, data: { top: 64 } })
    }
    tick()
    assert.equal(jobs.size, 1)
    surface.destroy()
    assert.equal(jobs.size, 0)
    assert.equal(page.children.length, 0)
  }
})

test('runtime owns update options and ignores events after page destruction', () => {
  const page = runtime()
  page.example('dialog')
  const before = page.flushes.length
  page.engine.emit({
    type: '__UpdatePage',
    data: [{}, { timingFlag: 'state' }],
  })
  page.engine.emit({
    type: '__UpdateGlobalProps',
    data: [{}, { timingFlag: 'props' }],
  })
  assert.deepEqual(
    page.flushes.slice(before).map(([, options]) => options.__lynx_timing_flag),
    ['state', 'props'],
  )
  page.destroy()
  assert.equal(page.api.LynxRuntime.isDestroyed(), true)
  const count = page.flushes.length
  page.api.updatePage({}, {})
  assert.equal(page.flushes.length, count)
})

test('destroying both contexts drops a queued mount reply', () => {
  const page = runtime('deferred-component')
  const root = page.api.__CreatePage()
  const control = page.api.createDeferredComponent(root, {
    delayFrames: 1,
    render: () => page.node('late'),
  })
  page.tick(16)
  page.calls[0].reply({ code: 0, data: { width: 100, height: 80 } })
  page.tick(16)
  assert.equal(page.messages.length, 3)
  page.destroy()
  page.tick(16)
  assert.equal(root.children.length, 0)
  control.destroy()
})

test('estimated lists fill the viewport in one native operation without dropping cell identities', () => {
  const { api, node, flushes } = runtime('list')
  api.__CreatePage()
  const list = api.createList({
    data: [1, 2, 3],
    estimatedItemSize: 80,
    renderItem: () => node('story'),
  }).element
  assert.equal(list.attrs['experimental-batch-render-strategy'], 1)
  assert.equal(
    list.attrs['update-list-info']
      .insertAction[1]['estimated-main-axis-size-px'],
    80,
  )
  list.batch(list, 9, [0, 1, 2], [10, 11, 12])
  assert.equal(flushes.length, 1)
  assert.equal(flushes[0][0], list)
  const ids = flushes[0][1].elementIDs
  assert.equal(ids.length, 3)
  assert.equal(list.render(list, 9, 1, 15), ids[1])
  assert.equal(list.children.length, 3)
})

function registeredExamples() {
  const root = new URL('../../../apps/examples/', import.meta.url)
  const pages = []
  for (const component of readdirSync(root)) {
    const config = new URL(component + '/lynx.config.mjs', root)
    if (!existsSync(config)) continue
    const source = readFileSync(config, 'utf8').replace(
      /\/\/[^\n]*|\/\*[\s\S]*?\*\//g,
      '',
    )
    for (
      const [, entry] of source.matchAll(/['"]\.\/([\w-]+)\/index\.tsx['"]/g)
    ) {
      pages.push(component + '/' + entry)
    }
  }
  return pages.sort()
}
function slug(name) {
  return name.replace('/', '-').replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
}
const registered = registeredExamples()
const variants = registered.filter(page =>
  !page.endsWith('/Basic') && page !== 'ScrollCoordinator/List'
)
test('all public examples have distinct composition entries', () => {
  const directory = new URL('../', import.meta.url)
  const expected = registered.map(page => {
    const [component, entry] = page.split('/')
    const folder = component === 'Common' ? 'shared' : slug(component)
    const file = page === 'ScrollCoordinator/List' ? 'basic' : slug(entry)
    return folder + '/examples/' + file + '.js'
  })
  expected.push(
    'overlay/examples/basic.js',
    'portal/examples/basic.js',
    'presence/examples/basic.js',
  )
  assert.deepEqual(
    globSync('*/examples/*.js', { cwd: directory }).sort(),
    expected.sort(),
  )
})
for (const variant of variants) {
  test(
    variant + ' renders and tears down with the published page runtime',
    () => {
      const page = runtime()
      page.example(slug(variant))
      page.tick()
      page.tick()
      page.destroy()
    },
  )
}
test('range sliders clamp the moving endpoint until the gesture ends', () => {
  const { api, fire, calls } = runtime('slider')
  api.__CreatePage()
  const changes = []
  const slider = api.createSlider({
    defaultValue: [.25, .75],
    onValueCommit: v => changes.push([...v]),
  })
  fire(slider.element, 'touchstart', { x: 25, y: 1 })
  calls[0].reply({ code: 0, data: { width: 100, left: 0 } })
  fire(slider.element, 'touchmove', { x: 95, y: 1 })
  fire(slider.element, 'touchend', { x: 95, y: 1 })
  assert.deepEqual(changes, [[.75, .75]])
  slider.destroy()
})
test('disabled rows cannot move or be displaced', () => {
  const { api, node, fire } = runtime('sortable')
  api.__CreatePage()
  const list = api.createSortable({
    data: ['a', 'b', 'c'],
    itemHeight: 50,
    renderItem: item => ({ element: node(item), disabled: item === 'b' }),
  })
  for (const index of [1, 0]) {
    const row = list.element.children[index]
    fire(row, 'touchstart', { x: 0, y: 0 })
    fire(row, 'touchmove', { x: 0, y: 100 })
    fire(row, 'touchend')
    assert.deepEqual(
      [...list.getItems()],
      index ? ['a', 'b', 'c'] : ['c', 'b', 'a'],
    )
  }
  list.destroy()
})
test('looping swiper wraps in either direction and mirrors RTL drags', () => {
  const { api, node, fire } = runtime('swiper')
  api.__CreatePage()
  const swiper = api.createSwiper({
    data: [1, 2, 3],
    renderItem: () => node('card'),
    itemWidth: 100,
    loop: true,
    rtl: true,
  })
  swiper.swipePrev()
  assert.equal(swiper.getIndex(), 2)
  swiper.swipeNext()
  assert.equal(swiper.getIndex(), 0)
  for (const name of ['touchstart', 'touchmove', 'touchend']) {
    fire(swiper.element, name, { x: name === 'touchstart' ? 0 : 66, y: 1 })
  }
  assert.equal(swiper.getIndex(), 1)
  swiper.destroy()
})
test('an RTL start drawer measures its width and dismisses to the right', () => {
  const { api, node, fire } = runtime('sheet')
  const sheet = api.createSheet(api.__CreatePage(), {
    side: 'start',
    enableRTL: true,
    content: node('body'),
    snapPoints: ['fit'],
    duration: 0,
  })
  sheet.open()
  const panel = sheet.element.children[1]
  assert.match(panel.style, /right:0;width:max-content/)
  fire(panel, 'layoutchange', { width: 240, height: 800 })
  fire(panel, 'touchstart', { x: 100, y: 10 })
  fire(panel, 'touchmove', { x: 220, y: 10 })
  assert.match(panel.style, /translateX\(50%\)/)
  fire(panel, 'touchend')
  assert.equal(sheet.isOpen(), false)
  sheet.destroy()
})

test('the backdrop tracks the visible fraction of the largest snap point', () => {
  const { api, node } = runtime('sheet')
  const sheet = api.createSheet(api.__CreatePage(), {
    content: node('content'),
    snapPoints: [200, 400],
    duration: 0,
  })
  sheet.open()
  assert.match(sheet.backdrop.style, /opacity:0\.5$/)
  sheet.snapTo(1, { animate: false })
  assert.match(sheet.backdrop.style, /opacity:1$/)
  sheet.destroy()
})
test('custom swiper cards keep their logical positions in reverse paint order', () => {
  const { api, node } = runtime('swiper')
  api.__CreatePage()
  const swiper = api.createSwiper({
    data: ['first', 'second'],
    mode: 'custom',
    itemWidth: 100,
    renderItem: item => node(item),
    customAnimationFirstScreen: (_, i) => ({ zIndex: 2 - i }),
    customAnimation: () => ({ transform: 'scale(1)' }),
  })
  const cards = swiper.element.children[0].children
  assert.equal(cards[0].children[0].tag, 'second')
  assert.equal(cards[1].children[0].tag, 'first')
  assert.match(cards[1].style, /translateX\(-100px\)/)
  swiper.destroy()
})
test('the dialog close action can be nested inside a row of buttons', () => {
  const page = runtime()
  page.example('dialog-timing-race')
  const find = (element, label) =>
    element.classes?.split(' ').includes(label)
      ? element
      : element.children.map(child => find(child, label)).find(Boolean)
  const root = page.api.__GetPageElement()
  const trigger = find(root, 'demo-button')
  assert.ok(trigger)
  page.fire(trigger, 'tap')
  const close = find(root, 'dialog-action-muted')
  assert.ok(close)
  page.fire(close, 'tap')
  page.tick()
  assert.ok(!find(root, 'dialog-action-muted'))
  page.destroy()
})

test('a percentage-sized lazy slide has a measurable frame before mounting', () => {
  const { api, node } = runtime('swiper')
  api.__CreatePage()
  const swiper = api.createSwiper({
    data: [0, 1],
    itemHeight: 250,
    itemWidth: 220,
    renderItem: () => node('placeholder'),
  })
  const track = swiper.element.children[0]
  assert.match(track.style, /height:250px/)
  assert.match(track.children[0].style, /height:250px/)
  swiper.destroy()
})

test('OTP follows the keyboard and ignores late measurements after dismissal', () => {
  const page = runtime()
  page.example('input-otp-keyboard-aware')
  const input = page.nodes.find(n => n.tag === 'input')
  const responder = page.nodes.find(n => n.classes === 'responder')
  const keyboard = page.globalEvents.get('keyboardstatuschanged')
  page.fire(input, 'focus')
  keyboard('on', 308)
  page.tick()
  const rect = page.calls.at(-1)
  assert.equal(rect.name, 'boundingClientRect')
  assert.equal(rect.params.relativeTo, 'screen')
  rect.reply({ code: 0, data: { bottom: 788 } })
  assert.match(responder.style, /translateY\(-244px\)/)
  keyboard('on', 340)
  page.tick()
  const stale = page.calls.at(-1)
  keyboard('off', 0)
  page.tick()
  stale.reply({ code: 0, data: { bottom: 544 } })
  assert.match(responder.style, /translateY\(0px\)/)
  page.destroy()
  assert.equal(page.globalEvents.size, 0)
})

test('a keyboard-aware scroll view reserves space and keeps the current offset', () => {
  const page = runtime()
  page.example('input-keyboard-aware-in-scroll-view')
  page.globalEvents.get('keyboardstatuschanged')('on', 300)
  page.tick()
  page.fire(page.nodes.find(n => n.tag === 'input'), 'focus')
  for (
    const data of [{ bottom: 640 }, { top: 20, bottom: 800 }, { top: -180 }]
  ) {
    const rect = page.calls.at(-1)
    assert.equal(rect.name, 'boundingClientRect')
    rect.reply({ code: 0, data })
  }
  const scroll = page.calls.at(-1)
  assert.equal(scroll.name, 'scrollTo')
  assert.equal(scroll.params.offset, 288)
  assert.ok(page.nodes.some(n => n.style?.includes('height:248px')))
  page.destroy()
})

test('sortable uses measured heights and gaps across consecutive drags', () => {
  const { api, node, fire } = runtime('sortable')
  api.__CreatePage()
  const dragging = []
  const list = api.createSortable({
    data: ['a', 'b', 'c'],
    itemHeight: 64,
    renderItem: item => ({ element: node(item) }),
    onDragChange: value => dragging.push(value),
  })
  const [a, b, c] = list.element.children
  fire(a, 'layoutchange', { top: 24, height: 100 })
  fire(b, 'layoutchange', { top: 134, height: 80 })
  fire(c, 'layoutchange', { top: 224, height: 100 })
  function drag(dy) {
    fire(a, 'touchstart', { x: 0, y: 0 })
    fire(a, 'touchmove', { x: 0, y: dy })
    fire(a, 'touchend', { x: 0, y: dy })
  }
  drag(200)
  assert.deepEqual([...list.getItems()], ['b', 'c', 'a'])
  assert.match(a.style, /translateY\(200px\)/)
  assert.match(b.style, /translateY\(-110px\)/)
  assert.match(c.style, /translateY\(-110px\)/)
  drag(-110)
  assert.deepEqual([...list.getItems()], ['b', 'a', 'c'])
  assert.match(a.style, /translateY\(90px\)/)
  assert.match(c.style, /translateY\(0px\)/)
  assert.deepEqual(dragging, [true, false, true, false])
  list.destroy()
})

test('a pane-sized sheet keeps the outer backdrop at window width', () => {
  const { api, node } = runtime('sheet')
  const sheet = api.createSheet(api.__CreatePage(), {
    content: node('body'),
    positionerStyle: 'width:314px;left:39px;height:852px',
    duration: 0,
  })
  sheet.open()
  assert.match(sheet.element.children[1].style, /width:314px/)
  assert.match(sheet.backdrop.style, /width:100%/)
  assert.doesNotMatch(sheet.element.style, /width:314px/)
  sheet.destroy()
})

test('tapping a sheet child does not interrupt the snap or begin a drag', () => {
  const { api, fire, node, tick, jobs } = runtime('sheet')
  let time = 0
  api.Date = { now: () => time }
  let drags = 0
  const sheet = api.createSheet(api.__CreatePage(), {
    content: node('body'),
    snapPoints: [300, 800],
    onDragStart: () => drags++,
  })
  sheet.open()
  tick()
  tick()
  time = 430
  tick()
  sheet.snapTo(1)
  const panel = sheet.element.children[1]
  time += 400
  tick()
  const offset = Number(/translateY\(([\d.]+)/.exec(panel.style)[1])
  assert.ok(offset > 100 && offset < 160)
  const frames = [...jobs.keys()]
  fire(panel, 'touchstart', { x: 10, y: 30 })
  fire(panel, 'touchend', { x: 10, y: 30 })
  assert.equal(drags, 0)
  assert.deepEqual([...jobs.keys()], frames)
  sheet.destroy()
})

test('the SafeArea reader has a flexible body and a visible scroll child', () => {
  const page = runtime()
  page.example('sheet-safe-area')
  const body = page.nodes.find(n => n.classes === 'sheet-body')
  const scroll = page.nodes.find(n => n.domId === 'safe-area-scroll')
  assert.equal(scroll.parent, body)
  assert.match(body.style, /flex-grow:1/)
  assert.match(body.parent.style, /flex:1/)
  page.destroy()
})

test('a lazy item listens to its scroller before first layout and removes that listener', async () => {
  for (const explicit of [false, true]) {
    const { api, node, tick, calls, fire } = runtime('lazy-component')
    const page = api.__CreatePage()
    const scroll = api.__CreateScrollView()
    const group = node('view')
    api.__AppendElement(page, scroll)
    api.__AppendElement(scroll, group)
    const lazy = api.createLazyComponent({
      viewport: explicit ? scroll : undefined,
      render: () => node('child'),
    })
    api.__AppendElement(group, lazy.element)
    await Promise.resolve()
    assert.equal(scroll.events.get('scroll')?.size, 1)
    function layout(top) {
      tick(16)
      const outer = calls.shift()
      assert.equal(outer.el, scroll)
      const data = { top: 0, left: 0, width: 300, height: 200 }
      outer.reply({ code: 0, data })
      calls.shift().reply({ code: 0, data: { ...data, top } })
      tick(16)
      tick(16)
    }
    layout(850)
    assert.equal(lazy.isMounted(), false)
    fire(scroll, 'scroll', { scrollTop: 840 })
    layout(10)
    assert.equal(lazy.isMounted(), true)
    lazy.destroy()
    assert.equal(scroll.events.get('scroll').size, 0)
  }
})

test('BTS readiness replays only pending mounts and duplicate frame replies commit once', () => {
  const { api, node, tick, calls, messages, jobs } = runtime(
    'deferred-component',
  )
  const page = api.__CreatePage()
  const channel = api.lynx.getJSContext()
  const deliver = channel.dispatchEvent
  const dropped = []
  channel.dispatchEvent = event => dropped.push(event)
  let renders = 0
  const control = api.createDeferredComponent(page, {
    delayFrames: 2,
    placeholder: node('waiting'),
    render: () => {
      renders++
      return node('content')
    },
  })
  tick(16)
  calls.shift().reply({ code: 0, data: {} })
  tick(149)
  assert.equal(dropped.length, 1)
  tick(1)
  assert.equal(dropped.length, 2)
  assert.equal(dropped[0].data.revision, dropped[1].data.revision)
  channel.dispatchEvent = deliver
  channel.emit({ type: 'lynx-ui.mount-ready', data: {} })
  tick(16)
  const oldReply = messages.at(-1)
  assert.equal(oldReply.data.nextFrame, true)
  tick(16)
  tick(16)
  channel.emit(oldReply)
  tick(16)
  tick(16)
  channel.emit(messages.at(-1))
  assert.equal(control.isPending(), false)
  assert.equal(renders, 1)
  assert.equal(jobs.size, 0)
  assert.equal(page.children[0].tag, 'content')
})

test('a lost startup message recovers without a ready signal and retries stop on destroy', () => {
  const { api, node, calls, tick, jobs } = runtime('deferred-component')
  const page = api.__CreatePage()
  const channel = api.lynx.getJSContext()
  const deliver = channel.dispatchEvent
  for (const dispose of [false, true]) {
    channel.dispatchEvent = () => {}
    const control = api.createDeferredComponent(page, {
      render: () => node('ok'),
    })
    tick(16)
    calls.shift().reply({ code: 0, data: {} })
    if (dispose) control.destroy()
    channel.dispatchEvent = deliver
    tick(150)
    tick(16)
    tick(16)
    assert.equal(page.children.length, dispose ? 0 : 1)
    assert.equal(jobs.size, 0)
    if (!dispose) control.destroy()
  }
})

test('native input writes coalesce until layout and failed writes can be retried', () => {
  for (const multiline of [false, true]) {
    const { api, fire, calls } = runtime('input')
    api.__CreatePage()
    const input = api.createInput({ multiline })
    assert.equal(input.element.tag, multiline ? 'textarea' : 'input')
    input.setValue('first')
    input.setValue('same')
    assert.equal(calls.length, 0)
    fire(input.element, 'layoutchange')
    assert.equal(calls.length, 1)
    assert.equal(calls[0].params.value, 'same')
    calls[0].reply({ code: 1 })
    input.setValue('same')
    assert.equal(calls.length, 2)
    input.setValue('last')
    calls[1].reply({ code: 0 })
    calls[2].reply({ code: 1 })
    input.setValue('last')
    assert.equal(calls.length, 4)
    calls[3].reply({ code: 0 })
    input.setValue('last')
    fire(input.element, 'layoutchange')
    assert.equal(calls.length, 4)
    input.destroy()
  }
})

test('a closed force-mounted toast stays hidden across layout, exit and stale gestures', () => {
  const { api, node, fire, calls, tick, jobs } = runtime('toast')
  const page = api.__CreatePage()
  const content = node('message')
  const toast = api.createToast(page, {
    content,
    forceMount: true,
    show: false,
    draggable: true,
    swipeDirection: 'bottom',
    enterDelayFrames: 0,
    duration: 100,
  })
  const layer = content.parent
  assert.equal(page.children.length, 1)
  assert.match(layer.style, /pointer-events:none;opacity:0/)
  fire(layer, 'layoutchange', { top: 720, height: 40 })
  toast.show()
  calls.shift().reply({ code: 0, data: { height: 800, top: 52 } })
  assert.match(layer.style, /translateY\(80px\)/)
  tick()
  tick()
  tick()
  assert.match(layer.style, /translateY\(0px\)/)
  fire(content, 'touchstart', { x: 5, y: 5 })
  toast.hide()
  tick()
  fire(content, 'touchend', { x: 5, y: 5 })
  tick()
  assert.equal(toast.isOpen(), false)
  assert.match(layer.style, /pointer-events:none;opacity:0/)
  assert.equal(jobs.size, 0)
  toast.destroy()
})

test('OTP filters before truncation and completes only on a transition to full', () => {
  const { api, fire, calls } = runtime('input-otp')
  api.__CreatePage()
  const completed = []
  const otp = api.createInputOTP({
    onChange: value => {
      if (value === '987654') otp.clear()
    },
    onComplete: value => completed.push(value),
  })
  const input = otp.element.children.at(-1)
  fire(input, 'input', { value: '1A3B5C' })
  assert.equal(otp.getValue(), '135')
  fire(input, 'input', { value: '1a2b3c4567' })
  otp.setValue('123450')
  otp.clear()
  otp.setValue('987654')
  assert.equal(otp.getValue(), '')
  assert.deepEqual(completed, ['123456', '987654'])
  const disabled = api.createInputOTP({
    disabled: true,
    autoFocus: true,
    invalid: true,
  })
  disabled.focus()
  assert.match(disabled.element.children[0].classes, /ui-invalid/)
  assert.ok(!calls.some(call => call.name === 'focus'))
  for (
    const [inputType, expected] of [['alphabetic', 'abC'], [
      'alphanumeric',
      '1abC2',
    ]]
  ) {
    const field = api.createInputOTP({ inputType, defaultValue: '1a b_C!2' })
    assert.equal(field.getValue(), expected)
  }
})

test('controlled inputs restore rejected edits and retain accepted edits', () => {
  const { api, fire, calls } = runtime('input')
  api.__CreatePage()
  const input = api.createInput({
    value: 'kept',
    onInput: value => {
      if (value === 'accept') input.setValue(value)
    },
  })
  fire(input.element, 'layoutchange')
  fire(input.element, 'input', { value: 'reject' })
  assert.equal(input.getValue(), 'kept')
  assert.equal(calls.at(-1).params.value, 'kept')
  fire(input.element, 'input', { value: 'accept' })
  assert.equal(input.getValue(), 'accept')
})

test('initial and synchronous tab selection center the last requested tab after layout', () => {
  for (const initialIndex of [0, 2]) {
    const { api, fire, calls, tick, node } = runtime('tab-group')
    api.__CreatePage()
    const tabs = api.createTabGroup({
      data: ['a', 'b', 'c'],
      initialIndex,
      renderItem: node,
    })
    if (!initialIndex) tabs.select(2)
    const selected = tabs.element.children[0].children[2]
    fire(selected, 'layoutchange', { width: 100 })
    calls.length = 0
    tick()
    assert.equal(calls[0].el, selected)
    assert.equal(calls[0].params.scrollIntoViewOptions.behavior, 'instant')
    fire(selected, 'layoutchange', { width: 128 })
    tick()
    assert.equal(calls.length, 1)
  }
})

test('only enqueued cells are reused and a batch reserves existing cells first', () => {
  const { api, node, calls } = runtime('list')
  api.__CreatePage()
  const list = api.createList({
    data: Array.from({ length: 120 }, (_, i) => String(i)),
    renderItem: node,
  })
  const el = list.element
  const first = el.render(el, 1, 0, 1)
  const second = el.render(el, 1, 1, 2)
  el.enqueue(el, 1, first)
  el.enqueue(el, 1, second)
  el.batch(el, 1, [2, 0], [3, 4])
  assert.equal(el.render(el, 1, 0, 5), first)
  assert.equal(el.render(el, 1, 2, 6), second)
  for (let i = 3; i < 112; i++) {
    el.enqueue(el, 1, second)
    assert.equal(el.render(el, 1, i, i + 4), second)
    assert.equal(el.children[1].children[0].tag, String(i))
  }
  assert.equal(el.children.length, 2)
  list.getVisibleCells(() => assert.fail('reply after destroy'))
  list.destroy()
  calls.at(-1).reply({ data: [] })
})

test('deferred content recovers from errors and missing measurement replies', () => {
  for (const failure of ['error', 'timeout']) {
    const { api, node, tick, calls, jobs } = runtime('deferred-component')
    const page = api.__CreatePage()
    const view = api.createDeferredComponent(page, {
      render: () => node('mounted'),
    })
    tick(16)
    if (failure === 'error') {
      for (let i = 0; i < 3; i++) {
        calls[i].reply({ code: 1 })
        tick(16)
      }
    } else tick(250)
    tick(16)
    tick(16)
    calls[0].reply({ code: 0, data: {} })
    assert.equal(view.isPending(), false)
    assert.equal(page.children.length, 1)
    assert.equal(jobs.size, 0)
  }
})

test('an old deferred example cannot render into the previous page on reload', () => {
  const t = runtime()
  t.example('deferred-component')
  t.tick(16)
  const pending = t.calls.splice(0)
  assert.ok(pending.length)
  t.api.updatePage({}, { reloadTemplate: true })
  const count = t.nodes.length
  for (const call of pending) {
    call.reply({ code: 0, data: { width: 300, height: 300 } })
  }
  for (let i = 0; i < 4; i++) t.tick(16)
  assert.equal(t.nodes.length, count)
})

test('lazy visibility handles an empty line and ignores an obsolete exit', () => {
  const { api, node, tick, calls } = runtime('lazy-component')
  api.__CreatePage()
  const lazy = api.createLazyComponent({
    render: () => node('body'),
    unmountOnExit: true,
  })
  function layout(top) {
    tick(16)
    const data = { left: 0, top: 0, width: 200, height: 200 }
    calls.shift().reply({ code: 0, data })
    calls.shift().reply({ code: 0, data: { ...data, top, height: 0 } })
    tick(16)
  }
  layout(0)
  tick(16)
  assert.equal(lazy.isMounted(), true)
  lazy.check()
  layout(300)
  lazy.check()
  tick(16)
  assert.equal(lazy.isMounted(), true)
  lazy.destroy()
})

test('presence can reopen during its final exit callback', () => {
  const { api, node } = runtime('presence')
  const page = api.__CreatePage()
  const presence = api.createPresence(page, {
    element: node('card'),
    render: phase => {
      if (phase === 'left') presence.show()
    },
  })
  presence.show()
  presence.hide()
  assert.equal(presence.getPhase(), 'entered')
  assert.equal(presence.isMounted(), true)
})

test('feed request failures restore loading and refresh state and reserve footer keys', () => {
  const { api, node, calls } = runtime('feed-list')
  api.__CreatePage()
  const keys = []
  function fail() {
    throw new Error('failed request')
  }
  const feed = api.createFeedList({
    data: ['footer'],
    getKey: x => x,
    renderItem: node,
    loadingFooter: node('loading'),
    onRefresh: fail,
    onLoadMore() {
      keys.push(list.attrs['update-list-info'].insertAction[0]['item-key'])
      fail()
    },
  })
  const list = feed.element.children[1]
  const key = list.attrs['update-list-info'].insertAction[0]['item-key']
  assert.throws(feed.loadMore, /failed request/)
  assert.throws(feed.loadMore, /failed request/)
  assert.notEqual(keys[0], key)
  assert.equal(keys.length, 2)
  assert.throws(feed.refresh, /failed request/)
  assert.equal(calls.at(-1).name, 'finishRefresh')
})

test('disabled buttons cannot toggle an independently bound dialog or popover', () => {
  const { api, fire, node } = runtime('dialog', 'popover', 'button')
  const page = api.__CreatePage()
  for (const create of [api.createDialog, api.createPopover]) {
    const trigger = api.createButton({ disabled: true, content: node('label') })
    const control = create(page, { trigger, content: node('body') })
    fire(trigger, 'tap')
    assert.equal(control.isOpen(), false)
    control.destroy()
  }
})

test('swipe actions lock the direction and respect a close inside onChange', () => {
  const { api, node, fire } = runtime('swipe-action')
  api.__CreatePage()
  const events = []
  const actionArea = node('action')
  actionArea.style = 'width:100px'
  const action = api.createSwipeAction({
    displayArea: node('display'),
    actionArea,
    onChange: open => {
      events.push(action.isOpen())
      if (open) action.closeActionArea()
    },
  })
  fire(actionArea, 'layoutchange', { width: 100 })
  function drag(x, y, end) {
    fire(actionArea.parent, 'touchstart', { x: 0, y: 0 })
    fire(actionArea.parent, 'touchmove', { x, y })
    fire(actionArea.parent, 'touchend', { x: end, y })
  }
  drag(-55, 300, -55)
  assert.deepEqual(events, [])
  drag(-40, 0, -60)
  assert.deepEqual(events, [true, false])
  assert.equal(action.isOpen(), false)
  assert.match(actionArea.style, /width:100px/)
})

test('a drag follows its finger through secondary touches and changing Android identifiers', () => {
  const { api, node } = runtime('draggable')
  api.__CreatePage()
  const drag = api.createDraggable({ content: node('child') })
  const touch = (identifier, x) => ({ identifier, pageX: x, pageY: 20 })
  function send(name, touches, changedTouches = touches) {
    for (const handler of drag.element.events.get('touch' + name)) {
      handler({ touches, changedTouches })
    }
  }
  send('start', [touch(548931145432, 0)])
  send('move', [touch(548931144888, 40)])
  assert.equal(drag.getPosition().x, 40)
  send('end', [touch(548931145480, 60)])
  assert.equal(drag.getPosition().x, 60)
  drag.reset()
  send('start', [touch(0, 0)])
  send('start', [touch(0, 30), touch(1, 70)], [touch(1, 70)])
  send('move', [touch(1, 65), touch(0, 35)])
  assert.equal(drag.getPosition().x, 35)
  send('end', [touch(0, 35)], [touch(1, 65)])
  send('end', [], [touch(0, 80)])
  assert.equal(drag.getPosition().x, 80)
})

test('a late slider measurement cannot override a newer value or choose a different handle', () => {
  const { api, fire, calls } = runtime('slider')
  api.__CreatePage()
  const commits = []
  const slider = api.createSlider({
    step: .1,
    onValueCommit: v => commits.push(v),
  })
  const box = { code: 0, data: { width: 100, left: 0 } }
  slider.setValue(.3)
  assert.equal(slider.getValue(), .3)
  assert.equal(slider.element.attrs['accessibility-value'], '0.3')
  fire(slider.element, 'touchstart', { x: 10, y: 0 })
  fire(slider.element, 'touchend', { x: 10, y: 0 })
  slider.setValue(.8)
  calls.shift().reply(box)
  assert.equal(slider.getValue(), .8)
  assert.deepEqual(commits, [])
  fire(slider.element, 'touchstart', { x: 20, y: 0 })
  fire(slider.element, 'touchcancel')
  calls.shift().reply(box)
  assert.deepEqual(commits, [.8])
  const range = api.createSlider({ defaultValue: [.25, .75] })
  fire(range.element, 'touchstart', { x: 25, y: 1 })
  fire(range.element, 'touchmove', { x: 95, y: 1 })
  calls.shift().reply(box)
  assert.deepEqual([...range.getValue()], [.75, .75])
})

test('a separate popover trigger can close its menu and edge placement uses page coordinates', () => {
  const { api, node, fire, tick, calls } = runtime('popover')
  const page = api.__CreatePage()
  const anchor = node('target')
  api.__SetID(anchor, 'target')
  const trigger = node('trigger')
  const content = node('menu')
  let outside = 0
  const pop = api.createPopover(page, {
    trigger,
    content,
    fixToId: 'target',
    onOutsideClicked: () => {
      outside++
      pop.hide()
    },
  })
  fire(trigger, 'tap')
  tick()
  while (calls.length > 0) {
    calls.shift().reply({
      code: 0,
      data: { width: 100, height: 100, top: 0, left: 0 },
    })
  }
  for (const handler of page.events.get('tap')) {
    handler({ target: { uid: trigger.id } })
  }
  fire(trigger, 'tap')
  assert.equal(outside, 0)
  assert.equal(pop.isOpen(), false)
  pop.destroy()
  const menu = node('menu')
  const edge = api.createPopover(page, {
    trigger: node('button'),
    content: menu,
    defaultShow: true,
  })
  const data = { width: 48, height: 48, top: 100, left: 12 }
  fire(edge.element, 'layoutchange', data)
  fire(menu.parent, 'layoutchange', { width: 264, height: 120 })
  calls.at(-1).reply({ code: 0, data })
  assert.match(menu.parent.style, /translate\(-12px,53px\)/)
})

test('paging uses integer indexes and limits the drag to configured bounce widths', () => {
  const { api, fire, node, calls } = runtime('swiper', 'view-pager')
  api.__CreatePage()
  const options = { data: ['a', 'b', 'c'], itemWidth: 250, renderItem: node }
  const pager = api.createViewPager(options)
  pager.scrollToPage(1.5)
  assert.equal(calls[0].params.index, 1)
  pager.scrollToPage(Number.NaN)
  assert.equal(calls.length, 1)
  const events = []
  const swiper = api.createSwiper({
    ...options,
    bounceConfig: {
      enable: true,
      startBounceItemWidth: 0,
      endBounceItemWidth: 80,
      endBounceItem: node('more'),
      onEndBounceItemBounce: ({ type, offset }) => events.push([type, offset]),
    },
  })
  const el = swiper.element
  fire(el, 'layoutchange', { width: 375 })
  fire(el, 'touchstart', { x: 0, y: 0 })
  fire(el, 'touchmove', { x: 330, y: 0 })
  assert.match(el.children[0].style, /translateX\(62.5px\)/)
  fire(el, 'touchend', { x: 330, y: 0 })
  swiper.swipeTo(1.5)
  assert.equal(swiper.getIndex(), 1)
  swiper.swipeTo(2)
  fire(el, 'touchstart', { x: 350, y: 0 })
  fire(el, 'touchmove', { x: 20, y: 0 })
  assert.match(el.children[1].style, /translateX\(-80px\)/)
  fire(el, 'touchend', { x: 20, y: 0 })
  assert.deepEqual(events, [['end', 80]])
  assert.match(el.children[1].style, /translateX\(0px\)/)
})

test('sheet reports completed snaps, cancels superseded callbacks and stays closed on release', () => {
  const { api, node, fire, tick } = runtime('sheet')
  let now = 0
  api.Date = { now: () => now }
  const events = []
  const sheet = api.createSheet(api.__CreatePage(), {
    content: node('body'),
    snapPoints: [200, 400],
    snapAnimation: { type: 'tween', duration: 300 },
    onSnapStart: i => events.push('start' + i),
    onSnapChange: i => events.push('done' + i),
  })
  sheet.open()
  tick()
  tick()
  now = 430
  tick()
  assert.deepEqual(events, ['done0'])
  sheet.snapTo(1)
  now += 140
  tick()
  assert.deepEqual(events, ['done0', 'start1'])
  sheet.snapTo(0)
  now += 310
  tick()
  assert.deepEqual(events, ['done0', 'start1', 'start0', 'done0'])
  const panel = sheet.element.children[1]
  fire(panel, 'layoutchange', { height: 200 })
  fire(panel, 'touchstart', { x: 0, y: 0 })
  fire(panel, 'touchmove', { x: 0, y: 9 })
  sheet.close()
  fire(panel, 'touchend', { x: 0, y: 9 })
  assert.equal(sheet.isOpen(), false)
})

function fixture(name, systemInfo) {
  const t = runtime()
  Object.assign(t.api.SystemInfo, systemInfo)
  t.example(name)
  function render() {
    t.tick()
    t.tick()
  }
  render()
  const page = t.api.__GetPageElement()
  const all = node => [node, ...node.children.flatMap(child => all(child))]
  const find = predicate => all(page).find(node => predicate(node))
  const label = node =>
    all(node).filter(n => n.tag === 'raw').map(n => n.attrs.text ?? n.text)
      .join(' ')
  function click(text) {
    const button = find(n => n.events.has('tap') && label(n).includes(text))
    assert.ok(button, text)
    t.fire(button, 'tap')
    render()
  }
  return { ...t, page, click, find, render, label }
}

test('controlled checkbox and OTP examples expose updated accessibility and invalid states', () => {
  const box = fixture('checkbox')
  const target = box.find(n => n.attrs['accessibility-label'] === 'Unchecked')
  box.fire(target, 'tap')
  box.render()
  assert.equal(target.attrs['accessibility-label'], 'Checked')
  assert.equal(target.attrs['accessibility-value'], 'true')
  const otp = fixture('input-otp-capabilities')
  assert.ok(otp.find(n => n.classes?.includes('ui-invalid')))
})

test('reconfiguring a radio group or a positioned sheet does not attach a child twice', () => {
  const group = fixture('radio-group-disabled')
  group.click('Disable group')
  group.click('Enable group')
  const sheet = fixture('sheet-positioner')
  sheet.fire(sheet.page.children[0], 'layoutchange', {
    width: 393,
    height: 852,
  })
  sheet.render()
  sheet.fire(sheet.find(n => n.classes === 'controls'), 'layoutchange', {
    width: 393,
    height: 70,
  })
  sheet.render()
  sheet.click('Resize')
  assert.match(sheet.label(sheet.page), /220 × 320/)
})

test('swiper size changes update the viewport and appends preserve the selected page', () => {
  const t = fixture('swiper-basic-update-size')
  const viewport = () =>
    t.find(n => n.events.has('touchstart') && n.events.has('layoutchange'))
  t.fire(viewport(), 'layoutchange', { width: 250 })
  t.click('SwipeNext')
  t.click('Add List Item')
  t.fire(viewport(), 'layoutchange', { width: 250 })
  assert.match(viewport().children[0].children[0].style, /translateX\(-266px\)/)
  t.click('Update Container Width')
  assert.match(viewport().style, /width:350px/)
})

function sheetGesture(options = {}) {
  const { api, node, fire, tick } = runtime('sheet')
  let now = 0
  api.Date = { now: () => now }
  const snaps = []
  const sheet = api.createSheet(api.__CreatePage(), {
    content: node('content'),
    viewportSize: 1000,
    snapPoints: [400, 600, 900],
    duration: 0,
    onSnapChange: i => snaps.push(i),
    ...options,
  })
  const panel = sheet.element.children[1]
  function advance(ms) {
    now += ms
    tick(ms)
  }
  function touch(type, y, x = 0) {
    fire(panel, 'touch' + type, { x, y })
  }
  sheet.open()
  advance(16)
  advance(16)
  advance(500)
  snaps.length = 0
  return {
    sheet,
    panel,
    snaps,
    touch,
    advance,
    layout: height => fire(panel, 'layoutchange', { height, width: height }),
  }
}

test('a slow sheet drag settles at the nearest detent across multiple stops', () => {
  const t = sheetGesture()
  t.layout(400)
  t.touch('start', 800)
  t.touch('move', 320)
  t.advance(500)
  t.touch('end', 320)
  assert.deepEqual(t.snaps, [2])
  t.layout(900)
  t.touch('start', 100)
  t.touch('move', 178)
  t.advance(500)
  t.touch('end', 178)
  assert.deepEqual(t.snaps, [2, 2])
  t.sheet.destroy()
})

test('sheet projects recent velocity, discards stale motion and allows a closing fling', () => {
  for (const pause of [0, 500]) {
    const t = sheetGesture()
    t.layout(400)
    t.touch('start', 800)
    t.touch('move', 780)
    t.advance(20)
    t.touch('move', 750)
    t.advance(pause)
    t.touch('end', 750)
    assert.deepEqual(t.snaps, [pause ? 0 : 2])
    t.layout(pause ? 400 : 900)
    t.touch('start', 100)
    t.touch('move', 110)
    t.advance(20)
    t.touch('move', 160)
    t.touch('end', 160)
    assert.equal(t.sheet.isOpen(), false)
    t.sheet.destroy()
  }
})

test('a cross-axis pan stays with the child for the entire touch on either axis', () => {
  for (const side of ['bottom', 'right']) {
    const t = sheetGesture({ side })
    t.layout(400)
    const before = t.panel.style
    const move = (x, y) =>
      side === 'bottom' ? t.touch('move', y, x) : t.touch('move', x, y)
    t.touch('start', 0)
    move(220, -54)
    move(60, -200)
    t.touch('end', -200, -200)
    assert.equal(t.panel.style, before)
    assert.deepEqual(t.snaps, [])
    t.sheet.destroy()
  }
})

test('one drag can expand the sheet, scroll, return to the top and collapse', () => {
  let scroll = 0
  const amounts = []
  const t = sheetGesture({
    snapPoints: [350, 650, 900],
    scrollOffset: () => scroll,
    scrollBy(amount) {
      amounts.push(Math.round(amount))
      scroll = Math.max(0, scroll + amount)
    },
  })
  t.layout(350)
  t.touch('start', 820)
  t.touch('move', 170)
  t.layout(900)
  t.touch('move', 270)
  t.touch('move', 520)
  t.touch('end', 520)
  assert.deepEqual(amounts, [100, -100])
  assert.deepEqual(t.snaps, [1])
  t.sheet.destroy()
})

test('a reversal splits a single move at the scroll boundary without waiting for a scroll event', () => {
  const amounts = []
  const t = sheetGesture({
    scrollOffset: () => 0,
    scrollBy: n => amounts.push(Math.round(n)),
  })
  t.layout(400)
  t.touch('start', 800)
  t.touch('move', 200)
  t.touch('move', 600)
  t.touch('end', 600)
  assert.deepEqual(amounts, [100, -100])
  assert.deepEqual(t.snaps, [1])
  t.sheet.destroy()
})

test('returning to fit keeps the visible edge continuous and tracks new measurements', () => {
  const t = sheetGesture({
    snapPoints: ['fit', '80%'],
    duration: 420,
    snapAnimation: { type: 'tween', duration: 200 },
  })
  for (const fit of [240, 360]) {
    t.layout(fit)
    t.sheet.snapTo(1, { animate: false })
    t.layout(800)
    t.sheet.snapTo(0)
    assert.match(t.sheet.backdrop.style, /opacity:1$/)
    t.advance(100)
    const opacity = Number(t.sheet.backdrop.style.split('opacity:')[1])
    assert.ok(Math.abs(opacity - (800 + fit) / 1600) < 0.001)
    t.advance(100)
    assert.match(t.panel.style, /height:max-content/)
    assert.equal(Number(t.sheet.backdrop.style.split('opacity:')[1]), fit / 800)
  }
  t.sheet.destroy()
})

test('a cancelled drag or opening fling recovers from the dismiss zone', () => {
  for (const cancelled of [true, false]) {
    const t = sheetGesture()
    t.touch('start', 100)
    t.touch('move', 420)
    t.advance(20)
    if (!cancelled) t.touch('move', 414)
    t.touch(cancelled ? 'cancel' : 'end', 414)
    assert.equal(t.sheet.isOpen(), true)
    assert.deepEqual(t.snaps, [0])
    t.sheet.destroy()
  }
})

test('taking over a tween uses the painted position and cancels its stale completion', () => {
  const t = sheetGesture({
    duration: 420,
    snapAnimation: { type: 'tween', duration: 200 },
  })
  t.sheet.snapTo(2)
  t.advance(100)
  t.touch('start', 100)
  t.touch('move', 150)
  t.touch('end', 150)
  t.advance(300)
  assert.deepEqual(t.snaps, [1])
  assert.match(t.panel.style, /height:600px;transform:translateY\(0px\)/)
  t.sheet.destroy()
})

test('a native scroll reaching the top gives only the unconsumed delta to the sheet', () => {
  let scroll = 120
  const t = sheetGesture({
    initialSnap: 2,
    scrollOffset: () => scroll,
    scrollBy: () => assert.fail('native scroll already consumed this movement'),
  })
  t.touch('start', 100)
  scroll = 70
  t.touch('move', 150)
  scroll = 0
  t.touch('move', 260)
  assert.match(t.panel.style, /translateY\(40px\)/)
  t.touch('end', 260)
  assert.deepEqual(t.snaps, [2])
  t.sheet.destroy()
})

test('sheet footer stays at the visible edge while the panel expands', () => {
  const t = fixture('sheet-gesture-fixed-footer')
  let time = 0
  t.api.Date = { now: () => time }
  t.click('Choose a payment method')
  time = 500
  t.render()
  const footer = t.find(n => n.classes === 'fixed-actions')
  const panel = t.find(n =>
    n.events.has('touchstart') && n.style?.includes('translateY(')
  )
  t.fire(footer, 'layoutchange', { height: 96 })
  t.fire(panel, 'touchstart', { x: 80, y: 500 })
  t.fire(panel, 'touchmove', { x: 80, y: 350 })
  const y = Number(/translateY\(([-.\d]+)px\)/.exec(footer.parent.style)[1])
  assert.ok(Math.abs(y + 96 - (852 * 0.55 + 150)) < 0.01)
  t.destroy()
})

test('a scrolled list only blocks a drag originating inside the scroller', () => {
  const t = fixture('sheet-gesture-list')
  let now = 0
  t.api.Date = { now: () => now }
  t.click('Open Sheet')
  now = 500
  t.render()
  t.click('90%')
  now += 2500
  t.render()
  const list = t.find(n => n.tag === 'list')
  const content = t.find(n => n.classes === 'gesture-sheet-inner')
  const panel = t.find(n =>
    n.events.has('touchstart') && n.style?.includes('translateY(')
  )
  t.fire(list, 'scroll', { scrollTop: 100 })
  const before = panel.style
  for (const inList of [true, false]) {
    const start = { x: 80, y: 110 }
    // Deliver the capture and bubble phases in native order.
    t.fire(content, 'touchstart', start)
    if (inList) t.fire(list, 'touchstart', start)
    t.fire(panel, 'touchstart', start)
    t.fire(panel, 'touchmove', { x: 80, y: 310 })
    assert.equal(panel.style === before, inList)
    t.fire(panel, 'touchend', { x: 80, y: 310 })
  }
  t.destroy()
})

test('sheet gestures respect the scroll position of both native scroll containers', () => {
  for (const kind of ['scroll-view', 'list']) {
    const t = fixture('sheet-gesture-' + kind)
    let time = 0
    t.api.Date = { now: () => time }
    t.click('Open Sheet')
    time = 500
    t.render()
    const scroll = t.find(n => n.tag === kind)
    if (kind === 'list') {
      assert.ok(scroll.attrs['update-list-info'].insertAction.length)
    }
    const panel = t.find(n =>
      n.style?.includes('translateY(') && n.events.has('touchstart')
    )
    t.fire(panel, 'layoutchange', { height: 350 })
    t.fire(scroll, 'scroll', { scrollTop: 180 })
    const before = panel.style
    t.fire(panel, 'touchstart', { x: 0, y: 100 })
    t.fire(panel, 'touchmove', { x: 0, y: 150 })
    assert.equal(panel.style, before)
    t.fire(panel, 'touchend', { x: 0, y: 150 })
    t.fire(scroll, kind === 'list' ? 'scrolltoupper' : 'scroll', {
      scrollTop: 0,
    })
    t.fire(panel, 'touchstart', { x: 0, y: 660 })
    t.fire(panel, 'touchmove', { x: 0, y: 10 })
    assert.ok(
      t.calls.some(call => call.name === 'scrollBy' && call.params.offset > 0),
    )
    assert.equal(scroll.attrs['enable-scroll'], false)
    if (kind === 'list') {
      assert.equal(scroll.attrs['user-interaction-enabled'], false)
    } else {
      assert.equal(scroll.attrs['user-interaction-enabled'], undefined)
      assert.equal(scroll.attrs['scroll-orientation'], 'vertical')
      assert.notEqual(scroll.attrs['scroll-y'], false)
    }
    t.fire(panel, 'touchend', { x: 0, y: 10 })
    assert.equal(scroll.attrs['enable-scroll'], true)
    if (kind === 'list') {
      assert.equal(scroll.attrs['user-interaction-enabled'], true)
    }
    t.destroy()
  }
})

test('sorting uses the designated handle and scrolls at the edge until release', () => {
  const t = fixture('sortable-performance')
  const handle = t.find(n => n.classes === 'drag-handle')
  assert.ok(handle.events.has('touchstart'))
  assert.ok(!t.find(n => n.classes === 'order-card').events.has('touchstart'))
  const { api, node, fire, tick, calls, jobs } = runtime('sortable')
  api.__CreatePage()
  const scroll = node('scroll-view')
  const sort = api.createSortable({
    data: ['a', 'b', 'c', 'd'],
    itemHeight: 50,
    scrollElement: () => scroll,
    renderItem: key => ({ element: node(key) }),
  })
  const row = sort.element.children[0]
  row.style = 'height:50px'
  fire(row, 'touchstart', { x: 0, y: 70 })
  fire(row, 'touchmove', { x: 0, y: 95 })
  calls[0].reply({ code: 0, data: { top: 0, height: 100 } })
  calls[1].reply({ code: 0, data: { top: 0, height: 200 } })
  for (let i = 0; i < 8; i++) tick()
  assert.equal(calls.at(-1).name, 'scrollBy')
  fire(row, 'touchend', { x: 0, y: 95 })
  assert.equal(jobs.size, 0)
  assert.match(row.style, /height:50px/)
  assert.deepEqual([...sort.getItems()], ['b', 'c', 'a', 'd'])
})

test('horizontal examples use native scroll slots and a recycled list track', () => {
  const scroll = fixture('scroll-view-bounces')
  const native = scroll.find(n => n.tag === 'scroll-view')
  assert.equal(native.attrs.bounces, true)
  assert.match(scroll.label(native.parent), /Start Bounce End Bounce/)
  scroll.fire(native, 'layoutchange', { width: 350 })
  scroll.fire(native, 'scroll', { scrollLeft: -42, scrollWidth: 700 })
  assert.match(native.parent.children[1].style, /translateX\(42px\)/)
  scroll.fire(native, 'scrollend')
  assert.match(native.parent.children[1].style, /translateX\(0px\)/)
  const feed = fixture('feed-list-horizontal')
  const root = feed.find(n => n.events.has('touchmove'))
  assert.match(feed.label(root), /Start Bounce End Bounce/)
  assert.ok(feed.find(n => n.tag === 'list'))
  assert.ok(fixture('swiper-bounces').find(n => n.classes === 'bounce-loading'))
})

test('custom toast uses the card CSS states without the default slide', () => {
  const t = fixture('toast-custom')
  t.click('Show Toast')
  t.render()
  const card = t.find(n => n.classes?.includes('toast-item'))
  assert.match(card.classes, /animation ui-open/)
  assert.doesNotMatch(card.parent.style, /translateY/)
})

test('percentage sheets use the embedded viewport and reopen at the initial detent', () => {
  const { api, fire, node } = runtime('sheet')
  const sheet = api.createSheet(api.__CreatePage(), {
    content: node('body'),
    snapPoints: ['45%', '90%'],
    duration: 0,
  })
  sheet.open()
  fire(sheet.element, 'layoutchange', { height: 700 })
  const panel = sheet.element.children[1]
  assert.match(panel.style, /height:315px/)
  sheet.snapTo(1)
  assert.match(panel.style, /height:630px/)
  sheet.close()
  sheet.open()
  assert.match(panel.style, /height:315px/)
  sheet.destroy()
})

test('delayed data from a previous swiper example cannot update a reloaded page', () => {
  const t = runtime()
  t.example('swiper-basic-update-size')
  const pending = [...t.jobs.values()]
  assert.ok(pending.length > 0)
  t.api.updatePage({}, { reloadTemplate: true })
  const current = [...t.jobs.keys()]
  for (const deliver of pending) deliver()
  assert.deepEqual([...t.jobs.keys()], current)
  t.destroy()
})

test('Disabled counts down, then stops responding to presses and releases its interval', () => {
  const page = runtime()
  page.example('button-disabled')
  const root = page.api.__GetPageElement().children[0]
  const enabled = root.children[1]
  page.fire(enabled, 'touchstart')
  assert.equal(enabled.children[0].classes, 'button active')
  page.fire(enabled, 'touchend')
  assert.equal(enabled.children[0].classes, 'button')
  const step = page.jobs.values().next().value
  for (let i = 0; i < 5; i++) step()
  const disabled = root.children[1]
  assert.equal(disabled.attrs['user-interaction-enabled'], false)
  assert.equal(disabled.events.has('tap'), false)
  assert.equal(disabled.children[0].classes, 'button disabled')
  assert.equal(page.jobs.size, 0)
  page.api.updatePage({}, { reloadTemplate: true })
  assert.equal(page.jobs.size, 1)
  page.destroy()
  assert.equal(page.jobs.size, 0)
})

test('PropagateTapEvent retains the last eight events and can clear the log', () => {
  const t = fixture('button-propagate-tap-event')
  const root = t.page.children[0]
  const list = t.find(n => n.classes === 'log-list')
  t.fire(t.find(n => n.classes === 'button-root'), 'tap')
  t.fire(root, 'tap')
  assert.match(t.label(list), /button clicked.*container clicked/)
  for (let i = 0; i < 8; i++) t.fire(root, 'tap')
  assert.equal(list.children.length, 8)
  assert.doesNotMatch(t.label(list), /button clicked/)
  t.fire(t.find(n => n.classes === 'log-clear-btn').parent, 'tap')
  assert.equal(list.children.length, 1)
  assert.match(t.label(list), /#11 .*log cleared/)
  t.destroy()
  assert.equal(root.events.get('tap').size, 0)
})

test('FeedList Refresh finishes the asynchronous refresh and alternates the dataset', () => {
  const t = fixture('feed-list-refresh')
  const refresh = t.find(n => n.tag === 'refresh')
  const list = t.find(n => n.tag === 'list')
  for (const source of ['refresh', 'initial']) {
    t.fire(refresh, 'startrefresh', { isManual: true })
    t.tick(1499)
    assert.equal(t.calls.length, 0)
    t.tick(1)
    assert.equal(t.calls.pop().name, 'finishRefresh')
    assert.match(
      list.attrs['update-list-info'].insertAction.find(item =>
        item.position === 1
      )['item-key'],
      new RegExp('^item:' + source + '-'),
    )
  }
  t.fire(refresh, 'startrefresh', { isManual: true })
  t.destroy()
  assert.equal(t.jobs.size, 0)
})

test('each extended example handles reload, late measurements and teardown', () => {
  for (const name of variants) {
    const page = runtime()
    page.example(slug(name))
    page.tick(16)
    const calls = page.calls.splice(0)
    page.api.updatePage({}, { reloadTemplate: true })
    for (const call of calls) {
      call.reply({
        code: 0,
        data: { left: 0, top: 0, width: 320, height: 270 },
      })
    }
    page.tick(16)
    page.destroy()
    page.tick()
    assert.equal(page.jobs.size, 0, name)
    assert.equal(page.globalEvents.size, 0, name)
  }
})

test('a disabled radio group blocks all items and preserves its selection', () => {
  const { api, fire } = runtime('radio-group')
  api.__CreatePage()
  const group = api.createRadioGroup({
    items: [{ value: 'a' }, { value: 'b' }],
    defaultValue: 'a',
    disabled: true,
    onValueChange: () => assert.fail('disabled group changed'),
  })
  fire(group.element.children[1], 'tap')
  assert.equal(group.getValue(), 'a')
  assert.match(group.element.children[0].classes, /ui-disabled/)
  group.destroy()
})

test('controlled OTP edits, clear and completion are requests until the owner accepts', () => {
  const { api, fire, calls } = runtime('input-otp')
  api.__CreatePage()
  const changes = []
  const completed = []
  const otp = api.createInputOTP({
    value: '12',
    length: 4,
    onChange(next) {
      changes.push(next)
      if (next === '1234') otp.syncValue(next)
    },
    onComplete: next => completed.push(next),
  })
  const editor = otp.element.children.at(-1)
  fire(editor, 'layoutchange')
  fire(editor, 'input', { value: '123' })
  assert.equal(otp.getValue(), '12')
  assert.equal(calls.at(-1).params.value, '12')
  fire(editor, 'input', { value: '1234' })
  assert.equal(otp.getValue(), '1234')
  assert.match(otp.element.classes, /ui-complete/)
  otp.clear()
  assert.equal(otp.getValue(), '1234')
  otp.syncValue('9 8')
  assert.equal(otp.getValue(), '98')
  assert.deepEqual(changes, ['123', '1234', ''])
  assert.deepEqual(completed, ['1234'])
  otp.destroy()
})

test('OTP capabilities accepts edits in the controlled example', () => {
  const t = fixture('input-otp-capabilities')
  const editor = t.find(n => n.tag === 'input')
  t.fire(editor, 'input', { value: '654321' })
  assert.match(t.label(t.page), /Complete: 654321/)
  t.fire(editor, 'input', { value: '65' })
  assert.match(t.label(t.page), /Value: 65/)
  t.destroy()
})

test('coincident slider handles separate in either direction and snapshots stay isolated', () => {
  for (const rtl of [true, false]) {
    for (const end of [20, 80]) {
      const { api, calls, fire } = runtime('slider')
      api.__CreatePage()
      const slider = api.createSlider({
        defaultValue: [.5, .5],
        enableRTL: rtl,
        onValueChange: value => {
          value[0] = 42
        },
      })
      const x = rtl ? 100 - end : end
      fire(slider.element, 'touchstart', { x: 50, y: 10 })
      calls[0].reply({ code: 0, data: { width: 100, left: 0 } })
      fire(slider.element, 'touchmove', { x, y: 10 })
      fire(slider.element, 'touchend', { x, y: 10 })
      slider.getValue()[0] = 0
      const [a, b] = slider.getValue()
      assert.ok(Math.abs(a - Math.min(.5, end / 100)) < 1e-6)
      assert.ok(Math.abs(b - Math.max(.5, end / 100)) < 1e-6)
      slider.destroy()
    }
  }
})

test('an invalid slider measurement never publishes NaN or strands the drag state', () => {
  for (const result of [{ code: 1 }, { code: 0, data: { width: 120 } }]) {
    const { api, calls, fire } = runtime('slider')
    api.__CreatePage()
    const events = []
    const control = api.createSlider({
      defaultValue: .4,
      onDragging: value => events.push(value),
    })
    fire(control.element, 'touchstart', { x: 60, y: 1 })
    fire(control.element, 'touchend', { x: 60, y: 1 })
    calls[0].reply(result)
    assert.equal(control.getValue(), .4)
    assert.equal(events.length % 2, 0)
    control.destroy()
  }
})

test('a disabled input does not accept platform edits, including late ones', () => {
  const { api, fire } = runtime('input')
  api.__CreatePage()
  const control = api.createInput({
    disabled: true,
    defaultValue: 'saved',
    onInput: () => assert.fail('disabled edit'),
  })
  fire(control.element, 'input', { value: 'late' })
  assert.equal(control.getValue(), 'saved')
  control.destroy()
})

test('lazy viewport resizing rechecks visibility and cancels obsolete measurements', () => {
  const { api, node, tick, fire, calls } = runtime('lazy-component')
  api.__CreatePage()
  const viewport = node('scroll-view')
  const lazy = api.createLazyComponent({ viewport, render: () => node('item') })
  const data = { top: 0, left: 0, width: 300, height: 200 }
  tick(16)
  const stale = calls.shift()
  fire(viewport, 'layoutchange', data)
  tick(16)
  assert.equal(calls[0]?.el, viewport)
  stale.reply({ code: 0, data })
  assert.equal(calls.length, 1)
  lazy.destroy()
  calls.shift().reply({ code: 0, data })
  assert.equal(calls.length, 0)
  assert.equal(viewport.events.get('layoutchange').size, 0)
})

test('scroll coordinator skips superseded measurements and calls after teardown', () => {
  const { api, node, calls } = runtime('scroll-coordinator')
  api.__CreatePage()
  const sc = api.createScrollCoordinator({
    headers: node('header'),
    slot: node('slot'),
  })
  sc.scrollIntoView(node('target'))
  const read = calls.shift()
  sc.scrollToTop(false)
  assert.equal(calls.shift().name, 'setFoldExpanded')
  read.reply({ code: 0, data: { top: 20 } })
  assert.equal(calls.length, 0)
  sc.destroy()
  sc.scrollIntoView(node('target'))
  sc.scrollToSticky()
  assert.equal(calls.length, 0)
})

test('a popover releases detached triggers and can be opened programmatically', () => {
  const { api, node, fire } = runtime('popover')
  const page = api.__CreatePage()
  const trigger = node('button')
  const content = node('content')
  const menu = api.createPopover(page, { trigger, content })
  menu.update({ trigger: null })
  fire(trigger, 'tap')
  assert.equal(menu.isOpen(), false)
  const next = node('next')
  menu.update({ trigger: next })
  fire(next, 'tap')
  assert.equal(menu.isOpen(), true)
  menu.destroy()
  assert.ok(!content.parent && !next.parent)
})

test('switching tooltip positioning modes invalidates parent-relative coordinates', () => {
  const { api, node, fire, tick, calls } = runtime('tooltip')
  const page = api.__CreatePage()
  const content = node('tip')
  const tip = api.createTooltip(page, { trigger: node('trigger'), content })
  const data = { width: 60, height: 24, top: 100, left: 120 }
  fire(tip.element, 'layoutchange', data)
  fire(content.parent, 'layoutchange', data)
  assert.match(content.parent.style, /translate\(0px,34px\)/)
  tip.update({ fixed: true })
  tick(40)
  while (calls.length > 0) calls.shift().reply({ code: 0, data })
  assert.match(content.parent.style, /translate\(120px,134px\)/)
})

test('destroying a sortable during a drag releases the scroll lock exactly once', () => {
  for (const immediate of [false, true]) {
    const { api, node, fire, calls, jobs } = runtime('sortable')
    api.__CreatePage()
    const changes = []
    const sort = api.createSortable({
      data: ['a', 'b'],
      itemHeight: 50,
      scrollElement: () => node('scroll-view'),
      renderItem: key => ({ element: node(key) }),
      onDragChange(active) {
        changes.push(active)
        if (active && immediate) sort.destroy()
      },
    })
    const row = sort.element.children[0]
    fire(row, 'touchstart', { x: 0, y: 70 })
    sort.destroy()
    if (immediate) assert.equal(calls.length, 0)
    for (const read of calls) {
      read.reply({ code: 0, data: { top: 0, height: 100 } })
    }
    assert.deepEqual(changes, [true, false])
    assert.equal(jobs.size, 0)
  }
})

test('radio hit areas extend outside the row and the popover backdrop covers the viewport', () => {
  for (const key of ['radio-group', 'radio-group-disabled']) {
    const item = fixture(key).find(n => n.classes === 'radio-option')
    assert.equal(item.children[0].attrs['hit-slop'].top, '8px')
    assert.match(item.style, /overflow:visible/)
  }
  const menu = fixture('popover-backdrop')
  const mask = menu.find(n => n.classes?.includes('popover-backdrop'))
  assert.match(
    mask.style,
    /position:absolute;top:-100vh;left:-100vw;width:300vw;height:300vh/,
  )
  menu.fire(mask, 'tap')
  assert.ok(!menu.find(n => n.classes?.includes('popover-content')))
})

test('the RTL bounce demo reverses the row without reversing native gesture coordinates', () => {
  const demo = fixture('scroll-view-bounces-rtl')
  const row = demo.find(n => n.classes === 'scroll-view-content')
  assert.match(row.style, /flex-direction:row-reverse/)
  assert.doesNotMatch(row.parent.style ?? '', /scaleX/)
})

test('a fling handed off by the sheet coasts until the next touch or teardown', () => {
  for (const stop of ['touch', 'snap', 'close', 'destroy', 'pause', 'cancel']) {
    let scroll = 0
    const t = sheetGesture({
      scrollOffset: () => scroll,
      scrollBy: offset => {
        scroll += offset
      },
    })
    t.layout(400)
    t.touch('start', 800)
    t.advance(500)
    t.touch('move', 300)
    for (let y = 290; y >= 200; y -= 10) {
      t.advance(16)
      t.touch('move', y)
    }
    if (stop === 'pause') t.advance(180)
    t.touch(stop === 'cancel' ? 'cancel' : 'end', 200)
    assert.equal(Math.round(scroll), 100)
    t.advance(300)
    if (stop === 'pause' || stop === 'cancel') {
      assert.equal(Math.round(scroll), 100)
    } else assert.ok(scroll > 230 && scroll < 260)
    if (stop === 'touch') t.touch('start', 400)
    if (stop === 'snap') t.sheet.snapTo(1)
    if (stop === 'close') t.sheet.close()
    if (stop === 'destroy') t.sheet.destroy()
    const frozen = scroll
    t.advance(160)
    assert.equal(scroll, frozen)
    t.sheet.destroy()
  }
})

test('bottom toasts enter from below even if the host measurement fails or never replies', () => {
  for (const reply of [true, false]) {
    const { api, node, fire, calls, tick, jobs } = runtime('toast')
    const page = api.__CreatePage()
    const toast = api.createToast(page, {
      content: node('card'),
      swipeDirection: 'bottom',
      enterDelayFrames: 0,
    })
    toast.show()
    const layer = toast.element.children[0]
    fire(layer, 'layoutchange', { top: 720, height: 40 })
    if (reply) calls[0].reply({ code: 1 })
    else tick(500)
    assert.match(layer.style, /translateY\([1-9][0-9.]*px\)/)
    tick()
    tick()
    tick()
    assert.match(layer.style, /translateY\(0px\)/)
    if (!reply) calls[0].reply({ code: 0, data: { top: 40, height: 850 } })
    assert.equal(jobs.size, 0)
    toast.destroy()
  }
})

test('imperative navigation supersedes an active swiper gesture, including its release', () => {
  const { api, node, fire } = runtime('swiper')
  api.__CreatePage()
  const changed = []
  const swiper = api.createSwiper({
    data: ['a', 'b', 'c', 'd'],
    itemWidth: 200,
    renderItem: node,
    onChange: i => changed.push(i),
  })
  fire(swiper.element, 'touchstart', { x: 200, y: 0 })
  fire(swiper.element, 'touchmove', { x: 60, y: 0 })
  swiper.swipeTo(2)
  fire(swiper.element, 'touchmove', { x: 50, y: 0 })
  fire(swiper.element, 'touchend', { x: 50, y: 0 })
  assert.equal(swiper.getIndex(), 2)
  assert.deepEqual(changed, [2])
  swiper.destroy()
  swiper.swipePrev()
  assert.deepEqual(changed, [2])
})

test('draggable callbacks receive snapshots and reset cancels the current drag', () => {
  const { api, node, fire } = runtime('draggable')
  api.__CreatePage()
  const corrupt = point => {
    point.x = 1000
  }
  const drag = api.createDraggable({
    content: node('card'),
    onDragStart: corrupt,
    onDrag: corrupt,
    onDragEnd: corrupt,
  })
  fire(drag.element, 'touchstart', { x: 10, y: 20 })
  fire(drag.element, 'touchmove', { x: 50, y: 30 })
  assert.equal(drag.getPosition().x, 40)
  fire(drag.element, 'touchend', { x: 50, y: 30 })
  assert.equal(drag.getPosition().x, 40)
  fire(drag.element, 'touchstart', { x: 10, y: 20 })
  fire(drag.element, 'touchmove', { x: 25, y: 30 })
  drag.reset()
  fire(drag.element, 'touchend', { x: 25, y: 30 })
  assert.equal(drag.getPosition().x, 0)
  drag.destroy()
})

test('a cancelled native gesture cannot commit a slider that failed measurement', () => {
  const { api, fire, calls } = runtime('slider')
  api.__CreatePage()
  let count = 0
  const slider = api.createSlider({
    onDragging: () => count++,
    onValueCommit: () => assert.fail('invalid commit'),
  })
  fire(slider.element, 'touchstart', { x: 30, y: 0 })
  calls.shift().reply({ code: 1 })
  fire(slider.element, 'touchcancel')
  assert.equal(count, 2)
})

test('destroyed tabs and pagers ignore queued imperative navigation', () => {
  const { api, node, calls, jobs } = runtime(
    'tab-group',
    'view-pager',
    'scroll-view',
  )
  api.__CreatePage()
  const options = { data: ['a', 'b'], renderItem: node }
  const pager = api.createViewPager(options)
  const tabs = api.createTabGroup(options)
  const scroll = api.createScrollView({ content: node('child') })
  tabs.destroy()
  pager.destroy()
  scroll.destroy()
  tabs.select(1)
  pager.scrollToPage(1)
  scroll.scrollTo(100)
  assert.equal(calls.length, 0)
  assert.equal(jobs.size, 0)
  assert.equal(tabs.getIndex(), 0)
})

test('ScrollView demos use the new scroller and raw scroll-view demos keep their native defaults', () => {
  for (
    const name of [
      'form-keyboard-aware',
      'scroll-view',
      'tab-group',
      'scroll-view-inner-flex',
    ]
  ) {
    const scroll = fixture(name).find(n => n.tag === 'scroll-view')
    assert.equal(scroll.attrs['scroll-view-new-arch'], true, name)
    // ReactLynx ScrollView defaults to singleSidedBounce: 'iOSBounces'.
    assert.equal(scroll.attrs.bounces, true, name)
  }
  const raw = fixture('scroll-view-scroll-by').find(n =>
    n.tag === 'scroll-view'
  )
  assert.notEqual(raw.attrs['scroll-view-new-arch'], true)
  assert.equal(raw.attrs['enable-scroll'], false)
})

test('updating slider state in a change handler preserves moves and emits a single final commit', () => {
  const { api, calls, fire } = runtime('slider')
  api.__CreatePage()
  const commits = []
  const slider = api.createSlider({
    onValueChange: next => slider.setValue(next),
    onValueCommit: next => commits.push(next),
  })
  fire(slider.element, 'touchstart', { x: 25, y: 0 })
  calls.shift().reply({ code: 0, data: { left: 0, width: 100 } })
  fire(slider.element, 'touchmove', { x: 60, y: 0 })
  fire(slider.element, 'touchend', { x: 90, y: 0 })
  assert.deepEqual(commits, [.9])
})

test('a popover portal leaves its trigger in the scroller and uses page coordinates', () => {
  const { api, node, calls, fire, tick, jobs } = runtime('popover')
  const page = api.__CreatePage()
  const scroll = node('scroll-view')
  api.__AppendElement(page, scroll)
  const content = node('menu')
  const trigger = node('trigger')
  const menu = api.createPopover(scroll, {
    trigger,
    content,
    portal: true,
    onOutsideClicked: () => menu.hide(),
  })
  fire(trigger, 'tap')
  const bubble = content.parent
  assert.equal(bubble.parent, page)
  assert.equal(trigger.parent, menu.element)
  assert.deepEqual(scroll.children, [menu.element])
  assert.match(bubble.style, /position:fixed/)
  fire(bubble, 'layoutchange', { width: 80, height: 40 })
  fire(menu.element, 'layoutchange', { width: 40, height: 30 })
  tick(16)
  menu.remeasure()
  assert.equal(calls.length, 0)
  tick(16)
  const measurement = calls.shift()
  assert.equal(measurement.el, menu.element)
  measurement.reply({
    code: 0,
    data: { left: 80, top: 100, width: 40, height: 30 },
  })
  assert.match(bubble.style, /translate\(60px,135px\)/)
  menu.remeasure()
  assert.doesNotMatch(bubble.style, /visibility:hidden/)
  const stale = calls.shift()
  menu.remeasure()
  calls.shift().reply({
    code: 0,
    data: { left: 80, top: 55, width: 40, height: 30 },
  })
  stale.reply({ code: 0, data: { left: 80, top: 90, width: 40, height: 30 } })
  assert.match(bubble.style, /translate\(60px,90px\)/)
  for (const handler of page.events.get('tap')) {
    handler({ target: { uid: content.id } })
  }
  assert.equal(menu.isOpen(), true)
  fire(page, 'tap')
  assert.equal(bubble.parent, null)
  fire(trigger, 'tap')
  assert.equal(bubble.parent, page)
  menu.destroy()
  assert.deepEqual(page.children, [scroll])
  assert.deepEqual(scroll.children, [])
  assert.equal(jobs.size, 0)
})

test('the scroll example mounts its menu beside the scroller under the theme root', () => {
  const { page, find, destroy } = fixture('popover-with-scroll-view')
  const scroll = find(n => n.tag === 'scroll-view')
  const content = find(n => n.classes?.includes('popover-positioner'))
  assert.equal(content.parent.parent, scroll.parent)
  assert.equal(scroll.parent, page.children[0])
  destroy()
  assert.equal(content.parent, null)
})

test('a tooltip stays in its portal through an interrupted exit', () => {
  const { api, node, tick, jobs } = runtime('tooltip')
  const page = api.__CreatePage()
  const host = node('host')
  api.__AppendElement(page, host)
  let now = 0
  api.Date = { now: () => now }
  const content = node('label')
  const tip = api.createTooltip(page, {
    trigger: node('trigger'),
    portal: host,
    content,
    motion: {},
  })
  const bubble = content.parent
  tip.hide()
  assert.equal(bubble.parent, host)
  tip.show()
  now += 500
  tick()
  assert.deepEqual(host.children, [bubble])
  tip.hide()
  tip.destroy()
  assert.deepEqual(host.children, [])
  assert.equal(jobs.size, 0)
})

test('a fixed overlay keeps the same native parent during measurement, placement and reopen', () => {
  const { api, node, calls, tick } = runtime('popover')
  const page = api.__CreatePage()
  const content = node('menu')
  const pop = api.createPopover(page, {
    trigger: node('button'),
    content,
    fixed: true,
  })
  for (let i = 0; i < 2; i++) {
    pop.show()
    const bubble = content.parent
    assert.match(bubble.style, /position:fixed;/)
    assert.match(bubble.style, /visibility:hidden/)
    tick(40)
    while (calls.length > 0) {
      calls.shift().reply({
        code: 0,
        data: { width: 120, height: 40, left: 50, top: 120 },
      })
    }
    assert.match(bubble.style, /position:fixed;/)
    assert.doesNotMatch(bubble.style, /visibility:hidden/)
    pop.hide()
  }
  pop.destroy()
})

test('ScrollView follows the SDK 4.3 default and preserves explicit architecture overrides', () => {
  for (
    const [sdk, expected] of [['4.2.9', false], ['4.3.0', true], [
      '4.10.0',
      true,
    ], ['5.0', true]]
  ) {
    const { api } = runtime('scroll-view')
    api.SystemInfo.lynxSdkVersion = sdk
    api.__CreatePage()
    for (const enableNewArch of [undefined, true, false]) {
      const scroll = api.createScrollView({ enableNewArch })
      assert.equal(
        !!scroll.element.attrs['scroll-view-new-arch'],
        enableNewArch ?? expected,
        sdk,
      )
      scroll.destroy()
    }
  }
})

test('Android sheet handoff uses one scroll owner without applying iOS deceleration', () => {
  const t = fixture('sheet-gesture-scroll-view', {
    platform: 'Android',
    lynxSdkVersion: '4.3.0',
  })
  let time = 0
  t.api.Date = { now: () => time }
  t.click('Open Sheet')
  time = 500
  t.render()
  const scroll = t.find(n => n.tag === 'scroll-view')
  assert.equal(scroll.attrs['scroll-view-new-arch'], true)
  const panel = t.find(n =>
    n.style?.includes('translateY(') && n.events.has('touchstart')
  )
  t.fire(panel, 'layoutchange', { height: 384 })
  t.fire(panel, 'touchstart', { x: 20, y: 700 })
  for (const y of [260, 240, 220, 200]) {
    time += 16
    t.fire(panel, 'touchmove', { x: 20, y })
  }
  t.fire(panel, 'touchend', { x: 20, y: 200 })
  const commands = () => t.calls.filter(c => c.name === 'scrollBy').length
  const count = commands()
  assert.ok(count > 0)
  time += 100
  t.tick(100)
  assert.equal(commands(), count)
  t.destroy()
})

test('SwipeAction uses the reference release curve and tracks drags without a transition', () => {
  const { api, node, fire } = runtime('swipe-action')
  api.__CreatePage()
  const actionArea = node('action')
  const action = api.createSwipeAction({
    displayArea: node('display'),
    actionArea,
  })
  fire(actionArea, 'layoutchange', { width: 150 })
  const row = actionArea.parent
  fire(row, 'touchstart', { x: 150, y: 0 })
  fire(row, 'touchmove', { x: 35, y: 0 })
  assert.match(row.style, /translateX\(-115px\).*transform 0ms/)
  fire(row, 'touchend', { x: 35, y: 0 })
  assert.match(
    row.style,
    /translateX\(-150px\).*transform 350ms cubic-bezier\(0,0,0.4,1\)/,
  )
  action.closeActionArea()
  assert.match(row.style, /translateX\(0px\).*transform 350ms/)
  action.destroy()
})

test('native bounce slots follow overscroll and emit one threshold event on scrollend', () => {
  const { api, node, fire, calls } = runtime('scroll-view')
  api.__CreatePage()
  const upper = node('start')
  const lower = node('end')
  const events = []
  const scroll = api.createScrollView({
    enableNewArch: true,
    bounceableOptions: {
      enableBounces: true,
      upperBounceItem: upper,
      lowerBounceItem: lower,
      startBounceTriggerDistance: 48,
      endBounceTriggerDistance: 24,
      onScrollToBounces: info => events.push(info.direction),
    },
  })
  const el = scroll.scrollElement
  assert.equal(el.attrs.bounces, true)
  assert.equal(scroll.element.events.has('touchmove'), false)
  fire(el, 'layoutchange', { height: 400 })
  const move = scrollTop =>
    fire(el, 'scroll', { scrollTop, scrollHeight: 1000 })
  move(-48)
  fire(el, 'scrollend')
  assert.deepEqual(events, [])
  move(-61)
  assert.match(upper.parent.style, /translateY\(61px\)/)
  move(-14)
  move(0)
  assert.deepEqual(events, [])
  fire(el, 'scrollend')
  fire(el, 'scrollend')
  move(630)
  assert.match(lower.parent.style, /translateY\(-30px\)/)
  fire(el, 'scrollend')
  assert.deepEqual(events, ['upper', 'lower'])
  scroll.scrollBy(80)
  assert.equal(calls.at(-1).el, el)
  assert.equal(calls.at(-1).params.offset, 80)
  scroll.setEnabled(false)
  move(-80)
  fire(el, 'scrollend')
  scroll.destroy()
  scroll.scrollBy(40)
  assert.equal(calls.length, 1)
  assert.ok([...el.events.values()].every(handlers => handlers.size === 0))
  assert.deepEqual(events, ['upper', 'lower'])
})

test('bounce options support booleans, a single edge and a callback without slots', () => {
  const { api, fire } = runtime('scroll-view')
  api.__CreatePage()
  for (const flag of [true, false]) {
    const scroll = api.createScrollView({ bounceableOptions: flag })
    assert.equal(scroll.element.attrs.bounces, flag)
    assert.equal(scroll.element, scroll.scrollElement)
    scroll.destroy()
  }
  const events = []
  const scroll = api.createScrollView({
    scrollOrientation: 'horizontal',
    bounceableOptions: {
      enableBounces: true,
      singleSidedBounce: 'lower',
      estimatedWidth: 300,
      onScrollToBounces: e => events.push(e.direction),
    },
  })
  for (const scrollLeft of [-40, 200, 240]) {
    fire(scroll.element, 'scroll', { scrollLeft, scrollWidth: 500 })
    fire(scroll.element, 'scrollend')
  }
  assert.deepEqual(events, ['lower'])
})

for (const component of ['scroll-view', 'feed-list']) {
  test(
    component
      + ' handles resisted drags, RTL, cancellation and interruption without an example',
    () => {
      const { api, node, fire, tick, jobs } = runtime(component)
      api.__CreatePage()
      let now = 0
      api.Date = { now: () => now }
      const events = []
      const create = api.createScrollView ?? api.createFeedList
      const control = create({
        data: ['card'],
        renderItem: node,
        enableNewArch: false,
        scrollOrientation: 'horizontal',
        enableRTL: true,
        bounceableOptions: {
          enableBounces: true,
          upperBounceItem: node('start'),
          lowerBounceItem: node('end'),
          startBounceTriggerDistance: 100,
          onScrollToBounces: e => events.push(e.direction),
        },
      })
      const el = control.scrollElement
      const root = control.element
      const track = root.children[0]
      const touch = (type, x, y = 0) => fire(root, 'touch' + type, { x, y })
      assert.equal(el.attrs.bounces, false)
      fire(el, 'layoutchange', { width: 393 })
      fire(el, 'scroll', { scrollLeft: 100, scrollWidth: 1000 })
      touch('start', 0)
      touch('move', -90)
      assert.doesNotMatch(track.style, /translate/)
      touch('move', -370)
      assert.match(track.style, /translateX\(-107\./)
      assert.equal(track.children[1].children[0].tag, 'start')
      assert.equal(track.children[2].children[0].tag, 'end')
      touch('end', -370)
      assert.deepEqual(events, ['upper'])
      now = 100
      tick()
      const during = track.style
      touch('start', 0)
      assert.equal(jobs.size, 0)
      assert.equal(track.style, during)
      touch('cancel', 0)
      now = 1000
      tick()
      assert.match(track.style, /translateX\(0px\)/)
      fire(el, 'scroll', { scrollLeft: 607, scrollWidth: 1000 })
      touch('start', 0)
      touch('move', 120, 200)
      assert.match(track.style, /translateX\(0px\)/)
      touch('move', 140)
      touch('end', 140)
      assert.deepEqual(events, ['upper', 'lower'])
      control.destroy()
      assert.equal(jobs.size, 0)
      assert.ok([...root.events.values()].every(set => set.size === 0))
    },
  )
}

test('native refresh owns the upper edge and the list can still bounce at the end', () => {
  const { api, node, fire, calls } = runtime('feed-list')
  api.__CreatePage()
  const events = []
  const list = api.createFeedList({
    data: ['row'],
    renderItem: node,
    onRefresh: (done, source) => {
      events.push(source)
      done(['next'])
    },
    bounceableOptions: {
      enableBounces: true,
      onScrollToBounces: info => events.push(info.direction),
    },
  })
  const refresh = list.scrollElement.parent
  list.startRefresh()
  assert.equal(calls.at(-1).el, refresh)
  assert.equal(calls.at(-1).name, 'autoStartRefresh')
  fire(list.scrollElement, 'layoutchange', { height: 400 })
  for (const y of [100, -100]) {
    if (y < 0) {
      fire(list.scrollElement, 'scroll', { scrollTop: 400, scrollHeight: 800 })
    }
    fire(list.element, 'touchstart', { x: 0, y: 0 })
    fire(list.element, 'touchmove', { x: 0, y })
    fire(list.element, 'touchend', { x: 0, y })
    if (y > 0) fire(refresh, 'startrefresh', { isManual: true })
  }
  assert.deepEqual(events, ['drag', 'lower'])
  assert.equal(calls.at(-1).name, 'finishRefresh')
  list.destroy()
})

test('coordinator refresh switches between whole-page and slot ownership', () => {
  const { api, node, fire, calls } = runtime('scroll-coordinator')
  api.__CreatePage()
  const events = []
  const control = api.createScrollCoordinator({
    headers: node('header'),
    slot: node('items'),
    refreshInSlot: true,
    refreshOptions: {
      headerContent: node('spinner'),
      enableRefresh: true,
      onRefreshOffsetChange: e => events.push(e.offset),
      onHeaderReleased: e => events.push(e.headerSize),
      onStartRefresh: e => events.push(e.triggeredBy),
    },
  })
  const el = control.element
  const coordinator = control.coordinatorElement
  assert.equal(coordinator.attrs['refresh-mode'], 'fold')
  fire(el.children[0], 'layoutchange', { height: 80 })
  fire(el, 'headeroffset', { offsetPercent: .5, isDragging: true })
  fire(el, 'headerreleased')
  control.startRefresh()
  fire(el, 'startrefresh', { isManual: false })
  control.finishRefresh()
  control.setRefreshEnabled(false)
  assert.equal(coordinator.attrs['refresh-mode'], 'page')
  assert.equal(coordinator.attrs.bounces, false)
  control.startRefresh()
  fire(el, 'startrefresh')
  control.setRefreshEnabled(true)
  control.destroy()
  control.startRefresh()
  control.finishRefresh()
  assert.deepEqual(calls.map(c => c.name), [
    'autoStartRefresh',
    'finishRefresh',
  ])
  assert.deepEqual(events, [40, 80, 'startRefresh'])
})

test('swiper autoplay pauses during a touch and cancels timers on update and destroy', () => {
  const { api, fire, tick, jobs, node } = runtime('swiper')
  api.__CreatePage()
  const swiper = api.createSwiper({
    data: ['a', 'b'],
    renderItem: node,
    itemWidth: 200,
    duration: 300,
    autoPlay: true,
    autoPlayInterval: 1200,
    loop: true,
  })
  tick(1499)
  assert.equal(swiper.getIndex(), 0)
  tick(1500)
  assert.equal(swiper.getIndex(), 1)
  fire(swiper.element, 'touchstart', { x: 0, y: 0 })
  tick()
  assert.equal(swiper.getIndex(), 1)
  fire(swiper.element, 'touchcancel')
  tick()
  assert.equal(swiper.getIndex(), 0)
  swiper.pause()
  assert.equal(jobs.size, 0)
  swiper.start()
  swiper.update({ autoPlay: false })
  assert.equal(jobs.size, 0)
  swiper.update({ autoPlay: true })
  assert.equal(jobs.size, 1)
  swiper.destroy()
  assert.equal(jobs.size, 0)
})

test('view pager interpolates string offsets from iOS and releases the event binding', () => {
  const { api, fire, node } = runtime('view-pager')
  api.__CreatePage()
  const offsets = []
  const pager = api.createViewPager({
    data: ['one', 'two'],
    renderItem: node,
    pageHeights: [260, 420],
    onOffsetChange: event => offsets.push(event.detail.offset),
  })
  fire(pager.element, 'offsetchange', { offset: '0.50' })
  assert.match(pager.element.style, /height:340px/)
  fire(pager.element, 'offsetchange', { offset: 1 })
  assert.match(pager.element.style, /height:420px/)
  pager.destroy()
  fire(pager.element, 'offsetchange', { offset: 0 })
  assert.deepEqual(offsets, ['0.50', 1])
})

test('reopening an animated popover or tooltip cancels the pending removal', () => {
  for (const name of ['tooltip', 'popover']) {
    const { api, tick, jobs, node } = runtime(name)
    const root = api.__CreatePage()
    let now = 0
    api.Date = { now: () => now }
    const content = node('label')
    const create = api.createTooltip ?? api.createPopover
    const control = create(root, {
      show: true,
      trigger: node('button'),
      content,
      motion: { initialScale: .6 },
    })
    const bubble = content.parent
    now = 500
    tick()
    control.hide()
    now += 100
    tick()
    assert.equal(bubble.parent, control.element)
    control.show()
    now += 500
    tick()
    assert.equal(bubble.parent, control.element)
    assert.match(content.style, /scale\(1\)/)
    control.hide()
    now += 250
    tick()
    assert.equal(bubble.parent, null)
    control.destroy()
    assert.equal(jobs.size, 0)
  }
})

test('a popover positions at a separate anchor while only the trigger toggles it', () => {
  const { api, node, fire } = runtime('popover')
  const page = api.__CreatePage()
  const trigger = node('button')
  const anchor = node('marker')
  api.__AppendElement(page, trigger)
  const menu = api.createPopover(page, {
    anchor,
    trigger,
    content: node('content'),
  })
  assert.equal(trigger.parent, page)
  assert.equal(anchor.parent, menu.element)
  fire(anchor, 'tap')
  assert.equal(menu.isOpen(), false)
  fire(trigger, 'tap')
  assert.equal(menu.isOpen(), true)
  menu.update({ trigger: undefined })
  fire(trigger, 'tap')
  assert.equal(menu.isOpen(), true)
  menu.update({ show: false })
  assert.equal(menu.isOpen(), false)
  menu.destroy()
  assert.equal(trigger.parent, page)
  assert.equal(anchor.parent, null)
})

test('sheet handoff uses the native scroll node and releases it without destroying the caller’s list', () => {
  const { api, node, fire, tick, calls } = runtime('sheet', 'feed-list')
  const root = api.__CreatePage()
  const scroll = api.createFeedList({ data: ['row'], renderItem: node })
  const sheet = api.createSheet(root, {
    scroll,
    content: scroll.element,
    snapPoints: [300, 600],
    duration: 0,
  })
  sheet.open()
  tick()
  tick()
  const panel = sheet.element.children[1]
  const list = scroll.scrollElement
  fire(panel, 'layoutchange', { height: 300 })
  fire(panel, 'touchstart', { x: 0, y: 700 })
  fire(panel, 'touchmove', { x: 0, y: 100 })
  assert.ok(
    calls.some(c =>
      c.el === list && c.name === 'scrollBy' && c.params.offset > 0
    ),
  )
  assert.equal(list.attrs['block-native-event'], true)
  sheet.destroy()
  assert.equal(list.attrs['enable-scroll'], true)
  assert.equal(list.attrs['block-native-event'], false)
  scroll.scrollTo(0)
  assert.equal(calls.at(-1).name, 'scrollToPosition')
  scroll.destroy()
})

test('a recycled feed uses the final edge offset even when the last scroll event was throttled', () => {
  const { api, node, fire } = runtime('feed-list')
  api.__CreatePage()
  const feed = api.createFeedList({
    data: ['row'],
    renderItem: node,
    scrollOrientation: 'horizontal',
    bounceableOptions: true,
  })
  const list = feed.scrollElement
  assert.equal(list.attrs['scroll-event-throttle'], 0)
  fire(list, 'layoutchange', { width: 393 })
  fire(list, 'scroll', { scrollLeft: 2011, scrollWidth: 3057 })
  fire(list, 'scrolltolower', { scrollLeft: 2011 })
  const pull = x => {
    fire(feed.element, 'touchstart', { x: 0, y: 0 })
    fire(feed.element, 'touchmove', { x, y: 0 })
    return feed.element.children[0].style
  }
  assert.doesNotMatch(pull(-135), /translateX/)
  fire(feed.element, 'touchend')
  fire(list, 'scrolltoloweredge', { scrollLeft: 2295 })
  assert.match(pull(-135), /translateX\(-62\./)
  feed.destroy()
})

test('standalone sheet positions a measured footer and releases borrowed content', () => {
  const { api, node, fire, tick } = runtime('sheet')
  const root = api.__CreatePage()
  const heights = []
  const footer = node('actions')
  const content = node('content')
  const sheet = api.createSheet(root, {
    content,
    footer,
    snapPoints: [300, 600],
    duration: 0,
    onFooterHeightChange: height => heights.push(height),
  })
  assert.match(footer.parent.style, /translateY\(100vh\)/)
  sheet.open()
  tick()
  tick()
  fire(footer, 'layoutchange', { height: 70 })
  fire(footer, 'layoutchange', { height: 70 })
  assert.match(footer.parent.style, /translateY\(230px\)/)
  sheet.snapTo(1, { animate: false })
  assert.match(footer.parent.style, /translateY\(530px\)/)
  fire(footer, 'layoutchange', { height: 80 })
  assert.match(footer.parent.style, /translateY\(520px\)/)
  sheet.destroy()
  fire(footer, 'layoutchange', { height: 100 })
  assert.deepEqual(heights, [70, 80, 0])
  assert.equal(footer.parent, null)
  assert.equal(content.parent, null)
})

test('sheet body insets account for header height, surface gaps and the current detent', () => {
  const { api, node, fire, tick } = runtime('sheet')
  const root = api.__CreatePage()
  const body = api.createSheetBody({
    viewportInsets: { top: 64, bottom: 24, start: 48 },
    enableRTL: true,
    content: node('reader'),
  })
  const sheet = api.createSheet(root, {
    content: body.element,
    body,
    surfaceInsets: { right: 20, bottom: 8 },
    snapPoints: [300, 592],
    viewportSize: 600,
    duration: 0,
  })
  sheet.open()
  tick()
  tick()
  fire(body.element, 'layoutchange', { height: 260 })
  assert.match(body.element.style, /padding:0px 28px 16px 0px/)
  sheet.snapTo(1, { animate: false })
  fire(body.element, 'layoutchange', { height: 552 })
  assert.match(body.element.style, /padding:24px 28px 16px 0px/)
  sheet.destroy()
  body.destroy()
  fire(body.element, 'layoutchange', { height: 500 })
  assert.match(body.element.style, /padding:24px 28px 16px 0px/)
})

for (const name of ['Popover', 'Tooltip']) {
  test(
    name
      + ' mirrors logical alignment and horizontal offsets without reopening',
    () => {
      const { api, fire, node } = runtime(name.toLowerCase())
      const content = node('content')
      const trigger = node('trigger')
      let opened = 0
      const pop = api['create' + name](api.__CreatePage(), {
        trigger,
        content,
        show: true,
        gap: 0,
        arrowSize: 0,
        autoAdjust: 'none',
        placement: 'top-start',
        crossAxisOffset: 5,
        onOpen: () => opened++,
      })
      const bubble = content.parent
      fire(pop.element, 'layoutchange', { width: 40, height: 40 })
      fire(bubble, 'layoutchange', { width: 120, height: 48 })
      assert.match(bubble.style, /translate\(5px,-48px\)/)
      pop.update({ enableRTL: true })
      assert.match(bubble.style, /translate\(-85px,-48px\)/)
      fire(bubble, 'layoutchange', { width: 120, height: 80 })
      assert.match(bubble.style, /translate\(-85px,-80px\)/)
      pop.update({ placement: 'bottom-end' })
      assert.match(bubble.style, /translate\(-5px,40px\)/)
      pop.update({ placement: 'right-start' })
      assert.match(bubble.style, /translate\(40px,5px\)/)
      pop.update({ position: 'left', alignment: 'end' })
      assert.match(bubble.style, /translate\(-120px,-35px\)/)
      pop.update({ enableRTL: false })
      assert.match(bubble.style, /translate\(-120px,-35px\)/)
      assert.doesNotMatch(bubble.style, /direction:/)
      assert.equal(opened, 1)
      pop.destroy()
    },
  )
}

test('an open popover can grow again after RTL changes its available width', () => {
  const { api, node, fire, calls, flushes } = runtime('popover')
  api.SystemInfo.pixelWidth = 320 * api.SystemInfo.pixelRatio
  const content = node('content')
  const menu = api.createPopover(api.__CreatePage(), {
    content,
    trigger: node('trigger'),
    defaultShow: true,
    autoAdjust: 'size',
    placement: 'bottom-start',
    gap: 0,
  })
  const bounds = { width: 40, height: 40, left: 260, top: 100 }
  const bubble = content.parent
  const measure = width => fire(bubble, 'layoutchange', { width, height: 32 })
  fire(menu.element, 'layoutchange', bounds)
  measure(200)
  calls.at(-1).reply({ code: 0, data: bounds })
  assert.match(bubble.style, /max-width:60px/)
  measure(60)
  menu.update({ enableRTL: true })
  assert.match(bubble.style, /max-width:300px/)
  assert.match(bubble.style, /translate\(-20px,40px\)/)
  measure(200)
  assert.match(bubble.style, /translate\(-160px,40px\)/)
  const count = flushes.length
  measure(200)
  assert.equal(flushes.length, count)
  menu.destroy()
})

test('swiper preserves mounted cards through spacing, size, direction and mode changes', () => {
  const { api, node, fire } = runtime('swiper')
  api.__CreatePage()
  const swiper = api.createSwiper({
    data: ['a', 'b', 'c'],
    renderItem: node,
    itemWidth: 100,
    itemHeight: 60,
    spaceBetween: 12,
    align: 'start',
    RTL: true,
  })
  fire(swiper.element, 'layoutchange', { width: 320 })
  const track = swiper.element.children[0]
  const [first, second] = track.children
  assert.match(first.style, /translateX\(220px\)/)
  assert.match(second.style, /translateX\(8px\)/)
  assert.doesNotMatch(track.style, /gap:/)
  swiper.update({ RTL: false, spaceBetween: 18, itemHeight: 70 })
  assert.match(track.style, /gap:18px/)
  assert.match(first.style, /height:70px/)
  assert.doesNotMatch(first.style, /transform:/)
  const writes = []
  const write = api.__SetInlineStyles
  api.__SetInlineStyles = (el, css) => {
    writes.push(el)
    write(el, css)
  }
  swiper.update({ spaceBetween: 20 })
  assert.equal(writes.length, 1)
  assert.equal(writes[0], track)
  swiper.update({ rtl: true, itemWidth: 110 })
  assert.match(second.style, /translateX\(-30px\)/)
  swiper.update({ rtl: false, mode: 'custom' })
  assert.doesNotMatch(track.style, /gap:/)
  assert.match(second.style, /translateX\(-110px\)/)
  writes.length = 0
  swiper.update({ spaceBetween: 24 })
  assert.equal(writes.length, 0)
  swiper.update({ mode: 'normal' })
  assert.equal(track.children[0], first)
  assert.match(track.style, /gap:24px/)
  assert.doesNotMatch(second.style, /transform:/)
  swiper.destroy()
})

test('swiper skips settled transitions and commits exact landings once, including loop wraps', () => {
  const { api, node, fire, flushes } = runtime('swiper')
  api.__CreatePage()
  for (const loop of [false, true]) {
    const changes = []
    const swiper = api.createSwiper({
      data: ['a', 'b', 'c'],
      renderItem: node,
      itemWidth: 100,
      spaceBetween: 12,
      align: 'start',
      loop,
      onChange: i => changes.push(i),
    })
    const el = swiper.element
    const target = loop ? el.children[0].children[0] : el.children[0]
    const touch = (type, x, y = 0) => fire(el, 'touch' + type, { x, y })
    const idle = flushes.length
    touch('start', 0)
    touch('move', 1, 80)
    touch('end', 1, 80)
    swiper.swipeTo(0)
    assert.equal(flushes.length, idle)
    touch('start', 0)
    touch('move', -112)
    const aligned = flushes.length
    touch('end', -112)
    swiper.swipeTo(1)
    assert.equal(flushes.length, aligned)
    assert.match(target.style, /transition:transform 0ms/)
    assert.deepEqual(changes, [1])
    touch('start', 0)
    touch('move', -65)
    touch('end', -65)
    assert.match(target.style, /transition:transform 300ms/)
    swiper.swipeTo(2)
    assert.match(target.style, /transition:transform 0ms/)
    if (loop) {
      touch('start', 0)
      touch('move', -112)
      touch('end', -112)
      assert.equal(swiper.getIndex(), 0)
      assert.match(target.style, /transition:transform 0ms/)
      assert.deepEqual(changes, [1, 2, 0])
    }
    swiper.destroy()
  }
})
