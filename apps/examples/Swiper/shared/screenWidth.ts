// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

export function getScreenWidth(): number {
  const { screenWidth } = lynx.__globalProps as { screenWidth?: number }
  return screenWidth ?? SystemInfo.pixelWidth / SystemInfo.pixelRatio
}

export function getContainerWidth(horizontalPadding: number): number {
  const width = getScreenWidth() - horizontalPadding
  return width
    || SystemInfo.pixelWidth / SystemInfo.pixelRatio - horizontalPadding
}
