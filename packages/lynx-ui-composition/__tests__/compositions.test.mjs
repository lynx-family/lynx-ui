// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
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
const variants = []
const directory = new URL('../', import.meta.url)
for (const folder of readdirSync(directory)) {
  const manifest = new URL(folder + '/examples.json', directory)
  if (!existsSync(manifest)) continue
  const { component, cases } = JSON.parse(readFileSync(manifest, 'utf8'))
  for (const variant of cases) variants.push(component + '/' + variant)
}
function slug(name) {
  return name.replace('/', '-').replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
}
test('all public examples have distinct composition entries', () => {
  const implementations = [...variants]
  const registered = registeredExamples()
  for (const page of registered) {
    if (page.endsWith('/Basic') || page === 'ScrollCoordinator/List') {
      assert.ok(packages.includes('lynx-ui-' + slug(page.split('/')[0])), page)
      implementations.push(page)
    }
  }
  assert.deepEqual(implementations.sort(), registered)
  assert.equal(
    new Set(implementations.map(name => slug(name))).size,
    registered.length,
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
