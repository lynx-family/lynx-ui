// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import process from 'node:process'

import { createRslib } from '@rslib/core'

const manifest = JSON.parse(fs.readFileSync('package.json', 'utf8'))
const stage = '.publish'
if (manifest.publishConfig?.directory !== stage) {
  throw new Error(
    'Expected an example package with publishConfig.directory set to .publish',
  )
}

function writeJson(name, value) {
  fs.writeFileSync(
    path.join(stage, name),
    JSON.stringify(value, null, 2) + '\n',
  )
}

// Recreate the package from the allowlist so removed entries cannot survive a second pack.
fs.rmSync(stage, { recursive: true, force: true })
fs.mkdirSync(stage)
for (
  const file of fs.globSync([...manifest.files, 'README.md'], {
    exclude: ['node_modules', 'dist/**/node_modules', stage],
  })
) {
  if (file === 'lynx.config.mjs') continue
  fs.cpSync(file, path.join(stage, file), { recursive: true })
}

// Inline repository helpers, leaving plugin imports for the consumer's installation.
const rslib = await createRslib({
  config: {
    source: { entry: { 'lynx.config': './lynx.config.mjs' } },
    // Skip the workspace wrapper that adds bundle analysis to every example.
    resolve: {
      alias: {
        '../../../tools/configs/exampleConfig.mjs': path.resolve(
          import.meta.dirname,
          '../configs/standaloneExampleConfig.mjs',
        ),
      },
    },
    lib: [{
      format: 'esm',
      syntax: 'esnext',
      autoExternal: { devDependencies: true },
    }],
    output: {
      distPath: { root: stage },
      cleanDistPath: false,
      filename: { js: '[name].mjs' },
    },
  },
})
await rslib.build()
const configPath = path.join(stage, 'lynx.config.mjs')
fs.writeFileSync(
  configPath,
  execFileSync('dprint', ['fmt', '--stdin', 'mjs'], {
    input: fs.readFileSync(configPath),
  }),
)

// Keep the project's globs but drop tsc's expanded file list, including workspace typings.
const tsc = createRequire(import.meta.url).resolve('typescript/bin/tsc')
const { compilerOptions, include, exclude } = JSON.parse(
  execFileSync(process.execPath, [tsc, '--showConfig'], { encoding: 'utf8' }),
)
compilerOptions.types = ['@lynx-js/types', '@lynx-js/rspeedy/client']
writeJson('tsconfig.json', { compilerOptions, include, exclude })

delete manifest.publishConfig.directory
delete manifest.publishConfig.linkDirectory
delete manifest.scripts.prepack
delete manifest.scripts.test
manifest.files.push('tsconfig.json')
manifest.devDependencies['@lynx-js/types'] ??= 'catalog:'
manifest.devDependencies.typescript ??= 'catalog:'
writeJson('package.json', manifest)
