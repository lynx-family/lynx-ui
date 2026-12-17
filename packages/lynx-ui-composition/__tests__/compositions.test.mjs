// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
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
  const { api, node, jobs, calls } = runtime('toast')
  const page = api.__CreatePage()
  const toast = api.createToast(page, {
    content: node('message'),
    autoCloseDelay: 2000,
  })
  toast.show()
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
  const { api, node, tick, jobs, calls } = runtime('toast')
  const page = api.__CreatePage()
  const toast = api.createToast(page, {
    content: node('message'),
    duration: 200,
  })
  toast.show()
  calls[0].reply({ code: 0, data: { top: 64 } })
  tick()
  assert.equal(toast.isOpen(), true)
  assert.equal(jobs.size, 0)
  toast.hide()
  tick()
  assert.equal(page.children.length, 0)
})
