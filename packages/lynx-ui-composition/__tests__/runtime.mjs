// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createContext, runInContext } from 'node:vm'

// XElement names available without host-specific aliases.
const openSourceElements = new Set([
  'list',
  'list-item',
  'input',
  'textarea',
  'viewpager',
  'viewpager-item',
  'refresh',
  'refresh-header',
  'scroll-coordinator',
  'scroll-coordinator-header',
  'scroll-coordinator-toolbar',
  'scroll-coordinator-slot',
  'scroll-coordinator-slot-drag',
])

// MTS and BTS run in separate VMs with queued messages and no shared globals.
// Tests control the order of native replies, animation frames and timeouts.
export function runtime(...names) {
  const nodes = []
  const jobs = new Map()
  const delays = new Map()
  const calls = []
  const flushes = []
  let next = 0
  let page
  function node(tag) {
    const element = {
      tag,
      id: nodes.length,
      attrs: {},
      children: [],
      events: new Map(),
    }
    nodes.push(element)
    return element
  }
  function later(fn, delay = 0) {
    jobs.set(++next, fn)
    if (delay) delays.set(next, delay)
    return next
  }
  function clear(id) {
    if (id == null) return
    assert.equal(typeof id, 'number')
    jobs.delete(id)
    delays.delete(id)
  }
  function fire(element, name, data = {}) {
    for (const handler of element.events.get(name) ?? []) {
      handler({ detail: data, target: { uid: element.id } })
    }
  }
  const api = createContext({
    setInterval: later,
    clearInterval: clear,
    setTimeout: later,
    clearTimeout: clear,
    requestAnimationFrame: later,
    cancelAnimationFrame: clear,
    __CreatePage: () => page = node('page'),
    __GetPageElement: () => page,
    __CreateView: () => node('view'),
    __CreateElement(tag) {
      assert.ok(
        openSourceElements.has(tag),
        'Unsupported native element: ' + tag,
      )
      return node(tag)
    },
    __CreateImage: () => node('image'),
    __CreateScrollView: () => node('scroll-view'),
    __CreateText: () => node('text'),
    __CreateRawText: text => ({ ...node('raw'), text }),
    __CreateList: (_, render, dispose, options, batch) => ({
      ...node('list'),
      render,
      enqueue: dispose,
      batch,
    }),
    __UpdateListCallbacks: (list, render) => {
      list.render = render
    },
    __GetElementUniqueID: el => el.id,
    __GetElementByUniqueID: id => nodes[id],
    __GetID: el => el.domId,
    __QuerySelector: (_, selector) =>
      nodes.find(el => '#' + el.domId === selector),
    __GetParent: el => el.parent,
    __GetTag: el => el.tag,
    __GetChildren: el => el.children,
    __AppendElement(parent, child) {
      assert.ok(!child.parent, 'Cannot mount the same node twice')
      parent.children.push(child)
      child.parent = parent
    },
    __RemoveElement(parent, child) {
      assert.equal(parent, child.parent)
      parent.children.splice(parent.children.indexOf(child), 1)
      child.parent = null
    },
    __SetID(el, id) {
      el.domId = id
    },
    __SetAttribute(el, key, value) {
      el.attrs[key] = value
    },
    __GetAttributeByName: (el, key) => el.attrs[key],
    __GetClasses: el => el.classes?.split(/\s+/) ?? [],
    __AddInlineStyle(el, key, value) {
      const rules = (el.style ?? '').split(';').filter(rule =>
        rule && !rule.startsWith(key + ':')
      )
      el.style = [...rules, key + ':' + value].join(';')
    },
    __SetClasses(el, value) {
      el.classes = value
    },
    __AddClass(el, name) {
      el.classes += ' ' + name
    },
    __SetInlineStyles(el, value) {
      el.style = value
    },
    __AddEventListener(el, name, fn, options) {
      if (name === 'scroll' && options?.capture) return
      if (!el.events.has(name)) el.events.set(name, new Set())
      el.events.get(name).add(fn)
    },
    __RemoveEventListener(el, name, fn) {
      el.events.get(name)?.delete(fn)
    },
    __FlushElementTree(...args) {
      flushes.push(args)
    },
    __InvokeUIMethod(el, name, params, reply) {
      calls.push({ el, name, params, reply })
    },
  })
  const messages = []
  const globalEvents = new Map()
  const emitter = {
    addListener: (name, listener) => globalEvents.set(name, listener),
    removeListener(name, listener) {
      if (globalEvents.get(name) === listener) globalEvents.delete(name)
    },
  }

  function target() {
    const events = new Map()
    return {
      addEventListener(type, callback) {
        if (!events.has(type)) events.set(type, new Set())
        events.get(type).add(callback)
      },
      removeEventListener(type, callback) {
        events.get(type)?.delete(callback)
      },
      emit(event) {
        for (const fn of events.get(event.type) ?? []) fn(event)
      },
    }
  }
  const native = target()
  const engine = target()
  const app = { callDestroyLifetimeFun() {} }
  api.SystemInfo = { pixelWidth: 1179, pixelHeight: 2556, pixelRatio: 3 }
  api.lynx = { getEngine: () => engine, getNative: () => native }
  function installWorker(source) {
    const main = target()
    const back = target()
    function post(receiver, event) {
      const copy = structuredClone(event)
      messages.push(copy)
      later(() => receiver.emit(copy))
    }
    main.dispatchEvent = event => post(back, event)
    back.dispatchEvent = event => post(main, event)
    api.lynx.getJSContext = () => main
    runInContext(
      source,
      createContext({
        lynx: {
          getApp: () => app,
          getJSModule: name => name === 'GlobalEventEmitter' ? emitter : null,
          getCoreContext: () => back,
          getNative: () => native,
        },
      }),
    )
  }
  function run(file, example = false) {
    const source = readFileSync(
      new URL('../dist/' + file, import.meta.url),
      'utf8',
    )
    if (!example) return runInContext(source, api)
    const config =
      /^<!doctype lynx>\s*<lynx engine-version="4\.2" config='([^']+)'>/.exec(
        source,
      )
    assert.ok(config)
    assert.equal(JSON.parse(config[1]).syncXElementRegistry, true)
    assert.doesNotMatch(source, /@import/)
    const background = [
      ...source.matchAll(/<script thread="background">([\s\S]*?)<\/script>/g),
    ]
    const usesWorker =
      /^(?:lazy-component|deferred-component)(?:-|\.)|^swiper-lazy\./.test(file)
      || /^(?:form-keyboard-aware|input-keyboard-aware-(?:view|in-scroll-view)|input-otp-(?:keyboard-aware|capabilities))\./
        .test(file)
    assert.equal(background.length, usesWorker ? 1 : 0)
    if (usesWorker) installWorker(background[0][1])
    else assert.doesNotMatch(source, /lynx-ui\.mount/)
    const scripts = [
      ...source.matchAll(/<script thread="main">([\s\S]*?)<\/script>/g),
    ]
    assert.equal(scripts.length, 1)
    assert.doesNotMatch(
      scripts[0][1],
      /\b(?:jsxs?|useState|useEffect|useMemo|useRef|useControl|useLatest)\s*\(|shared\/fixtures\//,
      file,
    )
    runInContext(scripts[0][1], api)
    api.renderPage()
    const root = page.children[0]
    if (root.children.length === 0 && root.events.has('layoutchange')) {
      fire(root, 'layoutchange', { width: 393, height: 852 })
      const snapshot = [...jobs]
      for (const [id, fn] of snapshot) if (jobs.delete(id)) fn()
    }
    assert.ok(root.children.length > 0)
  }
  if (
    names.some(name => ['lazy-component', 'deferred-component'].includes(name))
  ) {
    installWorker(
      readFileSync(
        new URL('../dist/mount.background.js', import.meta.url),
        'utf8',
      ),
    )
  }
  for (const name of names) run(name + '.js')
  return {
    api,
    messages,
    globalEvents,
    nodes,
    engine,
    destroy() {
      native.emit({ type: '__DestroyLifetime' })
      app.callDestroyLifetimeFun()
    },
    fire,
    node,
    jobs,
    calls,
    flushes,
    example: name => run(name + '.lynxml', true),
    tick(elapsed = Infinity) {
      for (const [id, fn] of [...jobs]) {
        if (!jobs.has(id)) continue
        const delay = delays.get(id) ?? 0
        if (delay > elapsed) {
          delays.set(id, delay - elapsed)
          continue
        }
        clear(id)
        fn()
      }
    },
  }
}
