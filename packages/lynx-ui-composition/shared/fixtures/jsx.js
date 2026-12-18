// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { flush, listen, pageId } from '../elements.js'
import { bindPage } from '../example.js'

// A page-local adapter for the TSX demo fixtures. Preserve the native element
// and its gesture across state updates. Only changed children are reattached.
let current
const mounted = new Map()
let visited
let pending
let effects
let tree
const same = (a, b) =>
  a && b && a.length === b.length && a.every((v, i) => Object.is(v, b[i]))

export const demoSystem = LynxRuntime.getSystemInfo()
export const demoGlobalProps = LynxRuntime.getGlobalProps()
const styleMaps = new Map()
export function fixtureStyle(node, styles) {
  const key = __GetElementUniqueID(node)
  const next = { ...styleMaps.get(key), ...styles }
  styleMaps.set(key, next)
  __SetInlineStyles(node, css(next))
}
export function demoSelector(id) {
  const node = __QuerySelector(__GetPageElement(), id, {})
  if (node) {
    return {
      setStyleProperty: (name, value) => {
        fixtureStyle(node, { [name]: value })
        flush()
      },
      invoke: (name, params) => __InvokeUIMethod(node, name, params, () => {}),
    }
  }
}
export const Fragment = props => props.children
export const forwardRef = render => props => render(props, props.ref)
export const memo = render => render
export const runOnBackground = fn => fn
export const runOnMainThread = fn => fn

export function jsx(type, props, ...children) {
  // Route a nested sheet's lowercase list through the native cell
  // callbacks instead of appending list-item views to an empty list.
  if (type === 'list') {
    type = props?.['main-thread:gesture']?.current?.List ?? type
  }
  const attributes = { ...props }
  if (children.length > 0) {
    attributes.children = children.length === 1
      ? children[0]
      : children
  }
  return { type, props: attributes }
}
export function values(input) {
  return [].concat(input).flat(Infinity).filter(item =>
    item != null && typeof item !== 'boolean'
  )
}
export function part(input, type) {
  for (const node of values(input)) {
    if (node.type === type) return node.props
    const found = node.props && part(node.props.children, type)
    if (found) return found
  }
}
export function useRef(initial) {
  const i = current.index++
  return current.hooks[i] ??= { current: initial }
}
export const useMainThreadRef = useRef
export function useState(initial) {
  const ref = useRef()
  if (!ref.set) {
    ref.current = typeof initial === 'function' ? initial() : initial
    ref.cleanup = () => {
      ref.disposed = true
    }
    ref.set = next => {
      if (ref.disposed) return
      const value = typeof next === 'function' ? next(ref.current) : next
      if (Object.is(value, ref.current)) return
      ref.current = value
      if (pending == null && !LynxRuntime.isDestroyed()) {
        pending = requestAnimationFrame(() => {
          pending = undefined
          paint()
          flush()
        })
      }
    }
  }
  return [ref.current, ref.set]
}
export function useMemo(make, deps) {
  const ref = useRef()
  if (!same(deps, ref.deps)) {
    ref.current = make()
    ref.deps = deps
  }
  return ref.current
}
export const useCallback = (fn, deps) => useMemo(() => fn, deps)
export function useEffect(effect, deps) {
  const ref = useRef()
  if (same(ref.deps, deps)) return
  ref.deps = deps
  effects.push(() => {
    ref.cleanup?.()
    const cleanup = effect()
    ref.cleanup = typeof cleanup === 'function' ? cleanup : undefined
  })
}

function assign(ref, value) {
  if (typeof ref === 'function') ref(value)
  else if (ref) ref.current = value
}
export function useLatest(props) {
  const ref = useRef(props)
  ref.current = props
  return ref
}
export function provide(key, value, children, slot = 'scope') {
  const previous = key.current
  key.current = value
  try {
    return nodes(children, slot).map(element => raw(element))
  } finally {
    key.current = previous
  }
}
export function useControl(make, deps = [], ref = undefined) {
  const slot = useRef()
  if (!same(slot.deps, deps)) {
    slot.cleanup?.()
    const api = make()
    slot.deps = deps
    slot.current = api
    slot.cleanup = () => {
      api.destroy?.()
      if (slot.ref?.current === api || typeof slot.ref === 'function') {
        assign(slot.ref, null)
      }
    }
  }
  if (slot.ref !== ref && slot.ref?.current === slot.current) {
    assign(slot.ref, null)
  }
  slot.ref = ref
  assign(ref, slot.current)
  return slot.current
}
export function raw(element) {
  return element ? { element } : null
}
export function css(style) {
  if (!style || typeof style === 'string') return style ?? ''
  return Object.entries(style).filter(([, v]) => v != null).map(([k, v]) => {
    const unit = typeof v === 'number'
        && ![
          'opacity',
          'flex',
          'flexShrink',
          'flexGrow',
          'zIndex',
          'fontWeight',
          'order',
        ].includes(k)
      ? 'px'
      : ''
    return k.replace(/[A-Z]/g, s => '-' + s.toLowerCase()) + ':' + v + unit
  }).join(';')
}
function create(tag) {
  if (tag === 'text') return __CreateText(pageId())
  if (tag === 'view') return __CreateView(pageId())
  if (tag === 'scroll-view') return __CreateScrollView(pageId())
  if (tag === 'image') return __CreateImage(pageId())
  return __CreateElement(tag, pageId())
}
export function sync(parent, previous, next) {
  if (same(previous, next)) return
  for (const old of previous) {
    if (!next.includes(old)) __RemoveElement(parent, old)
  }
  const keep = previous.filter(el => next.includes(el))
  let i = 0
  while (i < keep.length && keep[i] === next[i]) i++
  for (const node of keep.slice(i)) __RemoveElement(parent, node)
  for (const node of next.slice(i)) __AppendElement(parent, node)
}
function Intrinsic(type, props) {
  const node = useMemo(() => create(type), [])
  const state = useRef({ props: {}, children: [] }).current
  const prev = state.props
  state.props = props
  for (const [key, value] of Object.entries(props)) {
    if (
      key === 'children' || key === 'ref' || key === 'key'
      || prev[key] === value
    ) continue
    if (key === 'style') __SetInlineStyles(node, css(value))
    else if (key === 'className' || key === 'class') {
      __SetClasses(node, value ?? '')
    } else if (key === 'id') __SetID(node, value)
    else if (key === 'main-thread:gesture' && value?.current) {
      value.current.element = node
      if (!prev[key]) {
        listen(node, 'scroll', event => {
          const target = state.props[key]?.current
          if (target) target.offset = event.detail?.scrollTop ?? 0
        })
      }
    } else if (key === 'main-thread:ref') {
      assign(value, {
        setStyleProperties: styles => __SetInlineStyles(node, css(styles)),
      })
    } else if (typeof value === 'function') {
      const match = key.match(/^(?:main-thread:)?(?:bind|catch)(.+)$/)
      if (match && !prev[key]) {
        listen(node, match[1], e => state.props[key]?.(e))
      }
    } else if (value != null) __SetAttribute(node, key, value)
  }
  const children = nodes(props.children)
  sync(node, state.children, children)
  state.children = children
  assign(props.ref, node)
  return raw(node)
}
function dispose(instance) {
  for (const hook of instance.hooks) hook.cleanup?.()
}
function RenderItem(item, path) {
  if (item.element) return [item.element]
  const { type, props } = item
  let instance = mounted.get(path)
  if (instance && instance.type !== type) {
    dispose(instance)
    instance = undefined
  }
  if (!instance) {
    instance = { path, type, hooks: [] }
    mounted.set(path, instance)
  }
  const parent = current
  current = instance
  visited.add(path)
  instance.index = 0
  try {
    if (typeof item !== 'object') {
      const node = instance.rawText ??= __CreateRawText(String(item))
      if (instance.text !== undefined && instance.text !== item) {
        __SetAttribute(node, 'text', String(item))
      }
      instance.text = item
      return [node]
    }
    const out = typeof type === 'function'
      ? type(props)
      : Intrinsic(type, props)
    return nodes(out, 'return')
  } finally {
    current = parent
  }
}
export function nodes(input, slot = 'children') {
  const path = current?.path ?? ''
  const occurrences = new Map()
  const elements = []
  let index = 0
  for (const item of values(input)) {
    const key = item.props?.key ?? index
    const count = occurrences.get(key) ?? 0
    occurrences.set(key, count + 1)
    elements.push(
      ...RenderItem(item, path + '/' + slot + ':' + key + ':' + count),
    )
    index++
  }
  return elements
}
export function one(input, slot) {
  return nodes(input, slot)[0]
}
let children = []
function paint() {
  visited = new Set()
  effects = []
  const next = nodes(tree)
  sync(__GetPageElement(), children, next)
  children = next
  for (const [path, instance] of mounted) {
    if (visited.has(path)) continue
    mounted.delete(path)
    dispose(instance)
  }
  for (const effect of effects) effect()
}
export const root = {
  render(treeRoot) {
    tree = treeRoot
    bindPage(() => {
      __CreatePage('0', 0)
      paint()
      return () => {
        if (pending != null) cancelAnimationFrame(pending)
        pending = undefined
        for (const instance of mounted.values()) dispose(instance)
        mounted.clear()
        styleMaps.clear()
        children = []
      }
    })
  },
}
