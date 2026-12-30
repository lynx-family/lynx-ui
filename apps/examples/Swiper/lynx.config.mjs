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
      SwiperBasic: './Basic/index.tsx',
      SwiperCustomTinder: './CustomTinder/index.tsx',
      SwiperDifferentHeight: './DifferentHeight/index.tsx',
      SwiperBasicDynamic: './BasicDynamic/index.tsx',
      // Debug-only examples are intentionally excluded from the public registry.
      // SwiperEmptyDataBug: './EmptyDataBug/index.tsx',
      SwiperBasicUpdateSize: './BasicUpdateSize/index.tsx',
      SwiperWithGap: './WithGap/index.tsx',
      SwiperBounces: './Bounces/index.tsx',
      SwiperLoop: './Loop/index.tsx',
      SwiperCustom: './Custom/index.tsx',
      SwiperCustomScale: './CustomScale/index.tsx',
      SwiperIndicator: './Indicator/index.tsx',
      SwiperLazy: './Lazy/index.tsx',
      SwiperRTL: './RTL/index.tsx',
      SwiperRTLLoop: './RTLLoop/index.tsx',
      SwiperRTLLynxRTL: './RTLLoopLynxRTL/index.tsx',
      SwiperRTLCustom: './RTLCustom/index.tsx',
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
