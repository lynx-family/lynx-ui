// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { pluginLynxBundleAnalysisStats } from './bundleAnalysisStatsPlugin.mjs'
import { exampleConfig as standaloneConfig } from './standaloneExampleConfig.mjs'

export function exampleConfig(entry, options) {
  const config = standaloneConfig(entry, options)
  config.plugins.unshift(pluginLynxBundleAnalysisStats())
  return config
}
