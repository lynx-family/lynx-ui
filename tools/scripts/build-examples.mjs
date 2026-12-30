// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { execFileSync } from 'node:child_process'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..',
)

function runPnpm(args) {
  execFileSync('pnpm', args, {
    cwd: repoRoot,
    stdio: 'inherit',
  })
}

const forwardedArgs = process.argv.slice(2)

if (process.env['RSPEEDY_BUNDLE_ANALYSIS']) {
  // Build workspace library dependencies first via Turbo, then build example
  // packages with the bundle-analysis wrapper config so published
  // lynx.config.mjs files stay free of monorepo-only imports.
  runPnpm([
    'exec',
    'turbo',
    'build',
    '--filter=./apps/examples/*...',
    '--filter=!./apps/examples/*',
  ])
  runPnpm([
    '--filter',
    './apps/examples/*',
    '--workspace-concurrency=4',
    'exec',
    'rspeedy',
    'build',
    '--config',
    '../../../tools/configs/bundleAnalysisConfig.mjs',
    ...forwardedArgs,
  ])
} else {
  runPnpm([
    'exec',
    'turbo',
    'build',
    '--filter=./apps/examples/*',
    ...forwardedArgs,
  ])
}
