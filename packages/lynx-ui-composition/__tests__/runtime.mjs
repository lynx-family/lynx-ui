// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createContext, runInContext } from 'node:vm'

// The VM has no React, browser globals, worker context, or implicit timer loop.
// Tests control the order of native replies, animation frames and timeouts.
export function runtime(...names) {
  const nodes = []
  const jobs = new Map()
  const calls = []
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
  function later(fn) {
    jobs.set(++next, fn)
    return next
  }
  function clear(id) {
    assert.equal(typeof id, 'number')
    jobs.delete(id)
  }
  function fire(element, name, data = {}) {
    for (const handler of element.events.get(name) ?? []) {
      handler({ detail: data, target: { uid: element.id } })
    }
  }
  const api = createContext({
    setTimeout: later,
    clearTimeout: clear,
    requestAnimationFrame: later,
    cancelAnimationFrame: clear,
    __CreatePage: () => page = node('page'),
    __GetPageElement: () => page,
    __CreateView: () => node('view'),
    __CreateElement: node,
    __CreateImage: () => node('image'),
    __CreateScrollView: () => node('scroll-view'),
    __CreateText: () => node('text'),
    __CreateRawText: text => ({ ...node('raw'), text }),
    __CreateList: (_, render) => ({ ...node('list'), render }),
    __UpdateListCallbacks: (list, render) => {
      list.render = render
    },
    __GetElementUniqueID: el => el.id,
    __GetElementByUniqueID: id => nodes[id],
    __GetID: el => el.domId,
    __QuerySelector: (_, selector) =>
      nodes.find(el => '#' + el.domId === selector),
    __GetParent: el => el.parent,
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
    __SetAttribute(el, key, value) {
      el.attrs[key] = value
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
    __AddEventListener(el, name, fn) {
      if (!el.events.has(name)) el.events.set(name, new Set())
      el.events.get(name).add(fn)
    },
    __RemoveEventListener(el, name, fn) {
      el.events.get(name)?.delete(fn)
    },
    __FlushElementTree() {},
    __InvokeUIMethod(el, name, params, reply) {
      calls.push({ el, name, params, reply })
    },
  })
  function run(file, example = false) {
    const source = readFileSync(
      new URL('../dist/' + file, import.meta.url),
      'utf8',
    )
    if (!example) return runInContext(source, api)
    assert.match(source, /^<!doctype lynx>\s*<lynx engine-version="4.2">/)
    assert.doesNotMatch(source, /@import|thread="background"|getJSContext/)
    const scripts = [
      ...source.matchAll(/<script thread="main">([\s\S]*?)<\/script>/g),
    ]
    assert.equal(scripts.length, 1)
    runInContext(scripts[0][1], api)
    api.renderPage()
    assert.ok(page.children[0].children.length > 0)
  }
  for (const name of names) run(name + '.js')
  return {
    api,
    fire,
    node,
    jobs,
    calls,
    example: name => run(name + '.lynxml', true),
    tick() {
      const snapshot = [...jobs]
      for (const [id, fn] of snapshot) if (jobs.delete(id)) fn()
    },
  }
}
