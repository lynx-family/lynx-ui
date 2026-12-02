// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import type { MainThread } from '@lynx-js/types'

import type { InlineCornerStyles } from '../context'
import type { SheetContentProps, SheetCornerRadius } from '../types'
import { setElementStylesMT } from '../utils'

export type { InlineCornerStyles } from '../context'

export type CornerRadii = [
  topLeft: number | null,
  topRight: number | null,
  bottomRight: number | null,
  bottomLeft: number | null,
]

export function normalizeCornerRadius(radius: number | null | undefined) {
  return radius != null && Number.isFinite(radius)
    ? Math.max(0, radius)
    : null
}

export function normalizeCornerRadii(
  cornerRadius: SheetCornerRadius | undefined,
): CornerRadii {
  const scalar = typeof cornerRadius === 'number' ? cornerRadius : undefined
  const corners = typeof cornerRadius === 'object' ? cornerRadius : undefined
  return [
    normalizeCornerRadius(corners?.topLeft ?? scalar),
    normalizeCornerRadius(corners?.topRight ?? scalar),
    normalizeCornerRadius(corners?.bottomRight ?? scalar),
    normalizeCornerRadius(corners?.bottomLeft ?? scalar),
  ]
}

function normalizeCornerRadiusMT(radius: number | null | undefined) {
  'main thread'
  return radius != null && Number.isFinite(radius)
    ? Math.max(0, radius)
    : null
}

export function normalizeCornerRadiiMT(
  cornerRadius: SheetCornerRadius | undefined,
): CornerRadii {
  'main thread'
  const scalar = typeof cornerRadius === 'number' ? cornerRadius : undefined
  const corners = typeof cornerRadius === 'object' ? cornerRadius : undefined
  return [
    normalizeCornerRadiusMT(corners?.topLeft ?? scalar),
    normalizeCornerRadiusMT(corners?.topRight ?? scalar),
    normalizeCornerRadiusMT(corners?.bottomRight ?? scalar),
    normalizeCornerRadiusMT(corners?.bottomLeft ?? scalar),
  ]
}

function styleLength(value: string | number | undefined) {
  return typeof value === 'number' ? `${value}px` : value
}

export function extractInlineCornerStyles(
  surfaceStyle?: SheetContentProps['style'],
): InlineCornerStyles {
  return {
    borderRadius: styleLength(surfaceStyle?.borderRadius),
    corners: [
      styleLength(surfaceStyle?.borderTopLeftRadius),
      styleLength(surfaceStyle?.borderTopRightRadius),
      styleLength(surfaceStyle?.borderBottomRightRadius),
      styleLength(surfaceStyle?.borderBottomLeftRadius),
    ],
  }
}

export function sameCornerRadii(a: CornerRadii | null, b: CornerRadii) {
  'main thread'
  if (!a) return false
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3]
}

export function applySurfaceCornersMT(
  surface: MainThread.Element | null,
  radii: CornerRadii,
  previous: CornerRadii | null,
  inlineStyles: InlineCornerStyles,
  reapply = false,
  isBottomSide = false,
): CornerRadii | null {
  'main thread'
  if (!surface) return previous
  const canMirrorBottom = isBottomSide && radii[0] !== null
    && radii[0] === radii[1]
  const effectiveRadii: CornerRadii = isBottomSide
    ? [
      radii[0],
      radii[1],
      canMirrorBottom && inlineStyles.corners[2] == null ? radii[0] : null,
      canMirrorBottom && inlineStyles.corners[3] == null ? radii[0] : null,
    ]
    : radii
  if (!reapply && sameCornerRadii(previous, effectiveRadii)) return previous
  const keys = [
    'border-top-left-radius',
    'border-top-right-radius',
    'border-bottom-right-radius',
    'border-bottom-left-radius',
  ]
  const activeCount = keys.length
  const borderRadius = inlineStyles.borderRadius
  const inlineCorners = inlineStyles.corners
  let restoreShorthand = false
  if (borderRadius != null && previous) {
    for (let index = 0; index < activeCount; index++) {
      if (effectiveRadii[index] === null && previous[index] !== null) {
        restoreShorthand = true
        break
      }
    }
  }
  const styles: Record<string, string | null> = {}
  if (restoreShorthand && borderRadius != null) {
    styles['border-radius'] = borderRadius
  }
  for (let index = 0; index < activeCount; index++) {
    const key = keys[index]
    const radius = effectiveRadii[index]
    if (radius !== null) {
      if (reapply || restoreShorthand || radius !== previous?.[index]) {
        styles[key] = `${radius}px`
      }
    } else if (restoreShorthand) {
      const inline = inlineCorners[index]
      if (inline != null) styles[key] = inline
    } else if (previous?.[index] != null) {
      styles[key] = inlineCorners[index] ?? null
    }
  }
  if (Object.keys(styles).length > 0) {
    setElementStylesMT(surface, styles)
  }
  return effectiveRadii
}
