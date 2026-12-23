// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { defineConfig } from 'vitest/config'

// These pages run in an isolated main-thread context without ReactLynx.
export default defineConfig({
  root: import.meta.dirname,
  test: {
    name: 'lynx-ui-composition',
    environment: 'node',
  },
})
