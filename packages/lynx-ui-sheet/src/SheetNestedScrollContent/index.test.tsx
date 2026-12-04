// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { useState } from '@lynx-js/react'

import { fireEvent, render } from '@lynx-js/react/testing-library'
import { describe, expect, it } from 'vitest'

import { useSheetScrollGesture } from '../hooks'
import { SheetFooter } from '../SheetFooter'
import { SheetHandle } from '../SheetHandle'
import { SheetRoot } from '../SheetRoot'
import { SheetView } from '../SheetView'
import type { SheetScrollHandoff } from '../types'

import { SheetNestedScrollContent } from './index'

interface RecordedDetectorCall {
  op: 'set' | 'remove'
  target: string | undefined
  id: number
  simultaneous?: number[]
}

function getMainThreadGlobal() {
  return (
    globalThis as unknown as {
      lynxTestingEnv: {
        mainThread: {
          globalThis: Record<string, unknown>
        }
      }
    }
  ).lynxTestingEnv.mainThread.globalThis
}

function PaymentList({ footerHeight }: { footerHeight: number }) {
  const gesture = useSheetScrollGesture()
  return (
    <scroll-view
      id='nested-list'
      style={footerHeight > 0
        ? { marginBottom: `${footerHeight}px` }
        : undefined}
      scroll-orientation='vertical'
      bounces={true}
      event-through={false}
      main-thread:gesture={gesture}
    >
      <view id='nested-item-1' />
    </scroll-view>
  )
}

const SURFACE_VIEW_PROPS = { id: 'sheet-surface' }

function FixedFooterHarness({
  scrollHandoff = true,
  dragDisabled = false,
}: {
  scrollHandoff?: SheetScrollHandoff
  dragDisabled?: boolean
}) {
  const [footerHeight, setFooterHeight] = useState(0)
  return (
    <SheetRoot
      defaultShow={true}
      snapPoints={['55%', '90%']}
      initialSnap={0}
      screenHeight={800}
      dragDisabled={dragDisabled}
    >
      <SheetView>
        <SheetNestedScrollContent
          surfaceViewProps={SURFACE_VIEW_PROPS}
          scrollHandoff={scrollHandoff}
        >
          <SheetHandle id='sheet-handle' />
          <PaymentList footerHeight={footerHeight} />
          <SheetFooter onHeightChange={setFooterHeight}>
            <view id='footer-action' />
          </SheetFooter>
        </SheetNestedScrollContent>
      </SheetView>
    </SheetRoot>
  )
}

function spyDetectorCalls(run: (calls: RecordedDetectorCall[]) => void) {
  const mt = getMainThreadGlobal()
  const origSet = mt.__SetGestureDetector as
    | ((...args: unknown[]) => unknown)
    | undefined
  const origRemove = mt.__RemoveGestureDetector as
    | ((...args: unknown[]) => unknown)
    | undefined
  const calls: RecordedDetectorCall[] = []
  mt.__SetGestureDetector = (...args: unknown[]) => {
    const el = args[0] as
      | { getAttribute?: (key: string) => string | null, tagName?: string }
      | undefined
    const relationMap = args[4] as { simultaneous?: number[] } | undefined
    calls.push({
      op: 'set',
      target: el?.getAttribute?.('id') ?? el?.tagName,
      id: args[1] as number,
      simultaneous: relationMap?.simultaneous
        ? [...relationMap.simultaneous]
        : [],
    })
    return origSet?.(...args)
  }
  mt.__RemoveGestureDetector = (...args: unknown[]) => {
    const el = args[0] as
      | { getAttribute?: (key: string) => string | null, tagName?: string }
      | undefined
    calls.push({
      op: 'remove',
      target: el?.getAttribute?.('id') ?? el?.tagName,
      id: args[1] as number,
    })
    return origRemove?.(...args)
  }
  try {
    run(calls)
  } finally {
    mt.__SetGestureDetector = origSet
    mt.__RemoveGestureDetector = origRemove
  }
}

describe('SheetNestedScrollContent gesture wiring', () => {
  it('keeps simultaneous scroll-to-sheet relations intact across SheetFooter height rerenders and policy updates', () => {
    // Seed global lynxTestingEnv so mainThread.globalThis exists before spying.
    const warmup = render(<FixedFooterHarness />)
    warmup.unmount()

    spyDetectorCalls(calls => {
      const { container, rerender } = render(<FixedFooterHarness />)

      const mountSurfaceSet = calls.find(
        call => call.op === 'set' && call.target === 'sheet-surface',
      )
      const mountListSet = calls.find(
        call => call.op === 'set' && call.target === 'nested-list',
      )
      expect(mountSurfaceSet).toBeDefined()
      expect(mountListSet).toBeDefined()
      expect(mountListSet?.simultaneous).toEqual([mountSurfaceSet!.id])

      calls.length = 0
      const list = container.querySelector('#nested-list')!
      const footer = list.nextElementSibling!
      fireEvent.layoutchange(footer, {
        detail: { height: 96 },
        params: { height: 96 },
      })
      expect(list.getAttribute('style')).toContain('margin-bottom: 96px')
      expect(calls.filter(call => call.target === 'nested-list')).toEqual([])

      calls.length = 0
      rerender(<FixedFooterHarness scrollHandoff='expand-only' />)
      const policyListSet = calls.find(
        call => call.op === 'set' && call.target === 'nested-list',
      )
      expect(policyListSet?.id).toBe(mountListSet?.id)
      expect(policyListSet?.simultaneous).toEqual([mountSurfaceSet!.id])

      calls.length = 0
      rerender(<FixedFooterHarness scrollHandoff='expand-only' dragDisabled />)
      const disabledListSet = calls.find(
        call => call.op === 'set' && call.target === 'nested-list',
      )
      expect(disabledListSet?.simultaneous).toEqual([])

      calls.length = 0
      rerender(
        <FixedFooterHarness
          scrollHandoff='edge-collapse'
          dragDisabled={false}
        />,
      )
      const restoredListSet = calls.find(
        call => call.op === 'set' && call.target === 'nested-list',
      )
      expect(restoredListSet?.id).toBe(mountListSet?.id)
      expect(restoredListSet?.simultaneous).toEqual([mountSurfaceSet!.id])
    })
  })
})
