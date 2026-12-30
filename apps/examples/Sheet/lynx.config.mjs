// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { pluginQRCode } from '@lynx-js/qrcode-rsbuild-plugin'
import { pluginReactLynx } from '@lynx-js/react-rsbuild-plugin'
import { defineConfig } from '@lynx-js/rspeedy'

export default defineConfig({
  environments: {
    web: {},
    lynx: {},
  },
  source: {
    entry: {
      // For Website Examples
      SheetBasic: './Basic/index.tsx',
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
  },
  output: {
    distPath: {
      intermediate: '.rspeedy',
      root: 'dist',
    },
    filename: '[name].[platform].bundle',
  },
  tools: {
    rspack: {
      resolve: {
        mainFields: ['jsnext:source', 'lynx', 'module', 'browser'],
      },
    },
  },
  plugins: [
    pluginQRCode({
      schema(url) {
        return `${url}?fullscreen=true&luna_theme=lunaris-dark&bar_color=0d0d0d&bg_color=0d0d0d`
      },
    }),
    pluginReactLynx({
      enableCSSSelector: true,
      enableCSSInheritance: true,
      enableNewGesture: true,
    }),
  ],
})
