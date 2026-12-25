# Main Thread Script

When implementing an interaction, decide where the next update must run,
what data it needs, and who owns that data. For a drag, the main thread can
move the view on every frame. The background thread may only need to know
where the drag ended.

## Choose the execution thread

ReactLynx runs component logic on the background thread and can run
interaction code on the main thread. A **worklet** is a function compiled to
run on the main thread. Put `'main thread'` first in its body and use a
`main-thread:` event binding to run it directly when the event arrives.

This example assumes the component exposes a background `onDrop` callback.
The element ref and the last position belong to the component.

```tsx
const element = useMainThreadRef<MainThread.Element | null>(null)
const offset = useMainThreadRef(0)
const origin = useMainThreadRef(0)

function moveTo(x: number) {
  'main thread'
  offset.current = x
  element.current?.setStyleProperty('transform', `translateX(${x}px)`)
}

function finishDrag() {
  'main thread'
  runOnBackground(onDrop)(offset.current)
}

function resetFromBackground() {
  runOnMainThread(moveTo)(0)
}

return (
  <view
    main-thread:ref={element}
    main-thread:bindtouchstart={(event) => {
      'main thread'
      const point = event.touches[0]
      if (point) origin.current = point.pageX - offset.current
    }}
    main-thread:bindtouchmove={(event) => {
      'main thread'
      const point = event.touches[0]
      if (point) moveTo(point.pageX - origin.current)
    }}
    main-thread:bindtouchend={finishDrag}
  />
)
```

The origin accounts for the position at the start of each drag. A background
reset command can call `resetFromBackground` between drags. If the API promises
continuous progress events, forward the requested values while keeping the
visual update local.

## Capture only what the worklet needs

The compiler can read a captured member when it builds a worklet, before
the body runs. Optional chaining inside the body may be too late if a
captured object is missing.

```ts
// Risky when options.animation is absent during capture.
function start() {
  'main thread'
  animateTo(options.animation?.duration ?? 300)
}
```

Resolve the optional path in component scope. The worklet now captures a number.

```ts
const duration = options.animation?.duration ?? 300

function start() {
  'main thread'
  animateTo(duration)
}
```

For live data, read the owning ref inside the worklet. A number computed
during render will stay fixed until the worklet is updated.

## Give shared state one owner

Keep element refs and flags local when only one component uses them.
Passing a ref or motion value through React context does not guarantee that
a mutation in a nested descendant worklet will be visible to another component.

- For a continuous gesture, update state directly in the registered event
  worklet that owns the interaction.
- For a command from another component, expose a background function from
  the owner and let it schedule an owner-defined worklet.

For example, [TabsRoot](../../packages/lynx-ui-tab-group/src/TabsRoot.tsx)
exposes `selectTabByIndex`. It schedules `selectTabMT`, which updates the
selection and decides when to notify the background thread. Callers only
need the tab index.

## Match retained values to their lifetime

A main-thread ref can outlive a component. A saved event can point to its
target, which in turn holds event handlers. A stored callback can capture
other functions and background callbacks that keep the original ref alive.
Follow that chain when reviewing a ref, including values inside maps and
controllers.

### Store measurements separately from events

If velocity depends on two scroll samples, keep the previous position and
timestamp. Saving the entire event, even with a shallow spread, can retain
the target or nested objects.

```ts
const previous = useMainThreadRef<{ y: number, time: number } | null>(null)

function rememberScroll(event: ScrollEvent) {
  'main thread'
  previous.current = { y: event.detail.scrollTop, time: event.timestamp }
}
```

Reset plain measurements when the interaction requires it. They need no
special memory cleanup. If a consumer needs the original event, pass it
during dispatch and store only the fields needed afterward.

### Separate live access from identity

Prefer a direct `main-thread:ref` for a single element. When forwarding a
ref, propagate detachment to every strong copy. This callback handles both
attachment and detachment.

```ts
function bindElement(node: MainThread.Element | null) {
  'main thread'
  element.current = node
}
```

An early return on `null` before that assignment would keep the old element
alive. A render can detach a ref and immediately reattach the same node.
If a cache must recognize that node, keep its identity separately using a
stable primitive identifier or a weak key for the underlying object.
A replacement node must still receive its initial styles.

### Release registrations at the right boundary

| Resource                          | Release point                                                                                         |
| --------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Element subscription              | Unsubscribe before replacing or detaching the element. Subscribe once on attach.                      |
| Callback shared by multiple nodes | Release when the last user detaches or the owner unmounts. A single ref may detach temporarily.       |
| Animation, timer, or frame        | Cancel owned work on replacement or teardown. Drop saved callbacks and guard against late completion. |
| Child registration                | Remove the entry when the child leaves or changes keys. Check that it still belongs to that child.    |

[SheetBackdrop](../../packages/lynx-ui-sheet/src/SheetBackdrop/index.tsx)
unsubscribes its previous progress listener before handling a new attachment.
The backdrop owns its subscription. The shared motion value belongs to the
sheet and remains available to other consumers.

For a keyed registry, an older cleanup can arrive after a replacement has
claimed the same key. [TabsRoot](../../packages/lynx-ui-tab-group/src/TabsRoot.tsx)
checks the registration ID before deleting a width measurement.

Run cleanup on the thread that owns the resource. When a React effect
schedules main-thread cleanup, capture only what is needed to release the
registration. Avoid scheduling cleanup for every scalar ref.

## Investigate retention

1. Exercise the interaction that writes the ref. Repeat it on one page with
   fixed content. Keep the parent mounted when checking a child registry.
2. Compare with a control that changes only the suspected reference. For
   example, store scroll coordinates instead of the event. Avoid keeping
   element handles in the test itself.
3. Let animations and queued work finish. On Web, collect garbage in the
   page and the background worker when available. Compare several rounds
   and check whether counts level off after further renders and collection.
4. Inspect detached nodes and retained callbacks separately. A flat DOM
   count can hide a growing collection of worklet contexts. Trace a surviving
   instance back to the object keeping it alive. Verify native behavior
   separately before drawing conclusions about other platforms.

For regression tests, exercise observable behavior through the ReactLynx
testing library. Check cancellation and unmount during an interaction,
same-node rebinding, replacement, and remount where applicable. For example,
a replacement listener should receive one update and the old listener should
receive none. Keep runtime internals in diagnostic probes.
