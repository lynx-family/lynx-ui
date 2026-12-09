# Sheet scroll backend investigation

A single native `scroll-view` can drive a bottom panel with fixed stops and one
linear body. On December 8, 2026, it updated the panel roughly twice as often
during drag as the current `SheetNestedScrollContent` example on a physical
120 Hz iPhone. It also chose different release targets and coupled the handle
to the row offset. Both differences are visible in ordinary interactions.

## Matched iOS results

The physical-device comparison used the current Sheet from
[`8878267d`][baseline], fixed 25% and 75% open stops, and the same host with
`CADisableMinimumFrameDurationOnPhone=false`. These results are from the original
device trial. The example in this directory reproduces the layout and
interactions for inspection without the host's recording code.

| Gesture or measurement | Current nested Sheet | Stock `scroll-view` | Native scroll release-policy trial |
| --- | --- | --- | --- |
| Median interval between distinct panel positions, opening / collapsing under touch | 16.62 / 16.63 ms | 8.33 / 8.40 ms | 8.35 / 8.33 ms |
| Median time from held lift to within 2 pt of destination, open / collapse | 1,064 / 1,063 ms | 373 / 522 ms | 374 / 524 ms |
| 55 pt upward at 350 / 700 / 1,100 pt/s commanded input speeds | 25 / 25 / 75% | 75 / 75 / 75% | 25 / 25 / 75% after switching to recognizer velocity |
| Expand from the body, scroll rows, then pull down from the body | Rows moved 128 pt, then returned to the top at 75% | Same | Same |
| From 25%, drag up 365 pt and reverse 215 pt before lifting | Crossed into rows and back, settled at 75% | Crossed into rows and back, settled at 25% | Crossed into rows and back, settled at 25% |
| Pull the handle down 220 pt with rows scrolled about 200 pt | Collapsed to 25%, retained the row offset | Stayed at 75%, used the drag to move rows | Collapsed to 25%, retained the row offset |
| Second touch during the tail of opening | Reversed and returned to 25% | Reversed and returned to 25%, with about 1 pt of measured discontinuity | Same as stock |

The timing rows use five opening and five collapsing drags per backend. During
drag, the recorder sampled the handle's presentation position at touch delivery.
Instruments reported roughly 8.33 ms compositor intervals for both scrollers
during drag and in the first 300 ms after lift. Panel positions after lift were
sampled at roughly 16.67 ms, so the cadence of distinct released panel positions
is open. The re-grab on the two scrollers arrived about 328 ms after lift.
Earlier takeover during fast motion is open.

The continuous reversal left the panel 150 pt above the compact stop on the
current Sheet, 131 pt on stock scrolling, and 134 pt on the native release-policy
trial. The midpoint was about 136 pt. The next investigation needs to compare
gesture recognition and how much movement passes from the rows back to the panel
before retuning any release thresholds. A separate native spring trial settled
in about 315 ms in either direction, but its post-lift compositor cadence was
usually about 16.67 ms in this host, even when the animation requested 120 Hz.

## What stock scrolling can own

In the example, two spacer children put the panel at three native offsets:
closed, 25%, and 75% of the measured viewport. Below the expanded stop, the
offset represents the visible panel height. Above it, the excess represents how
far the rows have scrolled. The main-thread scroll handler keeps the handle
pinned and disables item snapping in the row range so the list can decelerate
freely. The native view owns per-frame movement. Only the proposed snap and the
end-of-scroll readout cross to React state.

The [iOS scroll view][ios] calculates the target inside
`scrollViewWillEndDragging` from UIKit's proposed offset, velocity, and child
geometry. `item-snap` exposes a factor, an offset, and a maximum snap count.
`bindsnap` reports the proposed target without a return value. `bindscrollend`
reports that movement has ended, and [`scrollTo` and `getScrollInfo`][methods]
let callers move to an offset and read the actual position. A `scrollTo` sent after the snap
event starts a separate operation. It cannot replace the original destination
at the point UIKit chooses it. The [Android implementation][android] has its
own snap path. Its endpoint, gesture and cadence parity have yet to be measured.

A single offset cannot encode a partly collapsed panel and a nonzero row offset
at the same time. Moving the handle with CSS can change what the panel looks like,
but it cannot give the handle a separate native scroll position. A second native
scroll view can store the row position. That approach still needs to demonstrate
same-touch transfer of movement and velocity across the two scrollers, including
reversal. Simply switching which view can scroll does not establish that
behavior.

## What the current Sheet guarantees

- [Gesture ownership][nested]. The panel and body already have independent
  offsets. The handle can collapse the panel while retaining the list position.
  An attached native scroll gesture can hand off to the panel, and
  [the ownership rules][ownership] also support expand-only, collapse from a
  touch that starts at the boundary, and disabled handoff. This abstraction
  works with a native `list` as well as a `scroll-view`.
- [Release and interruption][release]. The nested path projects signed panel
  velocity, applies a dismissal boundary, and selects from resolved snap points.
  During takeover, it can interrupt or resume the current animation. The
  release-policy trial matched the short flicks by using the pan recognizer's
  velocity. UIKit's delegate velocity and a position-difference estimator both
  picked different targets in some trials.
- [Composition and completion][api]. The frontend resolves local viewport
  percentages and content fit, manages controlled presence, and composes
  backdrop, surface, body, and footer. It distinguishes snap start from a
  changed snap after arrival, and open or close completion from a request to
  change visibility. A stock snap event can propose a stop without arriving
  there, and a scroll end can correspond to list movement alone. Reaching offset
  zero in the example is a geometric close. The public Sheet also clears its
  presence and completes the close lifecycle.

## A path to parity

Keep the stock backend scoped to fixed bottom stops with one linear body and
native release behavior. That configuration is sufficient to compare native
tracking and settling. For broader parity, prototype a native release and
ownership path that accepts resolved stops, identifies handle versus body at
touch-down, retains independent panel and row positions, and can choose the
release destination synchronously. It should expose the actual visible extent
and report arrival or interruption for the active move. Keep public state,
composition and callback semantics in the frontend.

Before proposing it as a Sheet backend, reproduce the short flick sweep,
handle collapse with retained rows, and the continuous reversal on the same
host. Measure distinct panel positions during release and try a second touch
while the panel is still moving quickly. Exercise the existing native `list`,
handoff policies, layout changes during motion, and controlled close/reopen.
Include Android and SDK compatibility checks before broadening availability.

## Reproduce the interactions

Run `pnpm --filter @lynx-example/lynx-ui-sheet dev` and open
`SheetScrollBackendComparison.lynx.bundle` in an iOS Lynx host with
`scroll-view` item snapping and new gestures enabled. Use the backend button
to reset to 25% and switch backends.

1. Drag up from a row at 25%. Keep moving until the panel reaches 75% and the
   rows scroll. Reverse the finger without lifting and release near the
   midpoint between stops.
2. Expand to 75% and scroll several rows. Pull the handle down. Compare the
   settled stop and the row offset before and after. Re-expand by the handle
   to see which rows reappear.
3. Start from 25% and compare short, slow upward pulls with short, fast flicks.
   Compare the last target with the settled readout. In the stock example,
   the target is a native offset in logical pixels. In the current Sheet,
   it is the requested open snap.
4. Use Closed, 25%, and 75% to exercise programmatic transitions. Try taking over
   an opening transition before it reaches its destination.

[baseline]: https://github.com/lynx-family/lynx-ui/commit/8878267de01481bac7dc08b193d83cf450e913a4
[ios]: https://github.com/lynx-family/lynx/blob/514d200c2a411dcf208db5c213eb91a0a1ddefc1/platform/darwin/ios/lynx/ui/scroll_view/LynxUIScroller.m#L995-L1069
[methods]: https://github.com/lynx-family/lynx/blob/514d200c2a411dcf208db5c213eb91a0a1ddefc1/platform/darwin/ios/lynx/ui/scroll_view/LynxUIScroller.m#L1375-L1455
[android]: https://github.com/lynx-family/lynx/blob/514d200c2a411dcf208db5c213eb91a0a1ddefc1/platform/android/lynx_android/src/main/java/com/lynx/tasm/behavior/ui/scroll/UIScrollView.java#L722-L814
[nested]: ../../../../packages/lynx-ui-sheet/src/SheetNestedScrollContent/index.tsx
[ownership]: ../../../../packages/lynx-ui-sheet/src/hooks/nestedScroll.ts
[release]: ../../../../packages/lynx-ui-sheet/src/hooks/useSheetGestures.ts
[api]: ../../../../packages/lynx-ui-sheet/docs/APIReference.mdx
