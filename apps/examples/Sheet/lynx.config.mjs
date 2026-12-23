// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { exampleConfig } from '../../../tools/configs/exampleConfig.mjs'

const defaultConfig = exampleConfig(
  {
    // For Website Examples
    SheetBasic: './Basic/index.tsx',
    SheetDragToResize: './DragToResize/index.tsx',
    SheetAutoHeight: './AutoHeight/index.tsx',
    SheetControlled: './Controlled/index.tsx',
    SheetDirectional: './Directional/index.tsx',
    SheetImperative: './Imperative/index.tsx',
    SheetAttached: './Attached/index.tsx',
    SheetFloating: './Floating/index.tsx',
    SheetFloatingFit: './FloatingFit/index.tsx',
    SheetGestureScrollView: './GestureScrollView/index.tsx',
    SheetTransition: './Transition/index.tsx',
    SheetSurfaceRef: './SurfaceRef/index.tsx',
    SheetGestureList: './GestureList/index.tsx',
    SheetGestureFixedFooter: './GestureFixedFooter/index.tsx',
    SheetGestureComposite: './GestureComposite/index.tsx',
    SheetPositioner: './Positioner/index.tsx',
    SheetSafeArea: './SafeArea/index.tsx',
    SheetFoldable: './Foldable/index.tsx',
    SheetFoldableInsetSheet: './FoldableInsetSheet/index.tsx',
    SheetFoldableInsetContent: './FoldableInsetContent/index.tsx',
    SheetFoldableInsetCloseButton: './FoldableInsetCloseButton/index.tsx',
    // For Internal Tests
    // Uncomment entries below when running internal tests for Sheet.
    /*     SheetControlledOpen: './ControlledOpen/index.tsx',
    SheetDefaultOpen: './DefaultOpen/index.tsx',
    SheetTablet: './Tablet/index.tsx',
    SheetInternalTest: './InternalTest/index.tsx', */
  },
)

export default defaultConfig
