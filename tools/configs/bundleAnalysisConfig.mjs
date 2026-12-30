// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import path from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

import { pluginLynxBundleAnalysisStats } from './bundleAnalysisStatsPlugin.mjs'

const localConfigUrl = pathToFileURL(
  path.resolve(process.cwd(), 'lynx.config.mjs'),
).href
const { default: localConfig } = await import(localConfigUrl)

export default {
  ...localConfig,
  plugins: [
    ...(localConfig.plugins ?? []),
    pluginLynxBundleAnalysisStats(),
  ],
}
