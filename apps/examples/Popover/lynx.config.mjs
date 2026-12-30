// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { pluginQRCode } from '@lynx-js/qrcode-rsbuild-plugin'
import { pluginReactLynx } from '@lynx-js/react-rsbuild-plugin'
import { defineConfig } from '@lynx-js/rspeedy'
import { pluginTailwindCSS } from 'rsbuild-plugin-tailwindcss'

export default defineConfig({
  environments: {
    web: {},
    lynx: {},
  },
  source: {
    entry: {
      PopoverBasic: './Basic/index.tsx',
      PopoverBasicTailwind: './BasicTailwind/index.tsx',
      PopoverOffsetAdjustment: './OffsetAdjustment/index.tsx',
      PopoverExtraAnchor: './ExtraAnchor/index.tsx',
      PopoverWithScrollView: './WithScrollView/index.tsx',
      PopoverBackdrop: './Backdrop/index.tsx',
      PopoverControlled: './Controlled/index.tsx',
      PopoverMotion: './Motion/index.tsx',
      PopoverCustomArrow: './CustomArrow/index.tsx',
      PopoverArrowAlignment: './ArrowAlignment/index.tsx',
      // Uncomment entries below when running internal tests for Popover.
      /* PopoverInternalTestFastToggle: './InternalTest/FastToggle/index.tsx',
      PopoverInternalTestAnimationCancel:
        './InternalTest/AnimationCancel/index.tsx',
      PopoverInternalTestWithScrollView: './InternalTest/WithScrollView/index.tsx',
      PopoverInternalTestBackdrop: './InternalTest/Backdrop/index.tsx', */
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
    pluginTailwindCSS({ config: 'tailwind.config.ts' }),
  ],
})
