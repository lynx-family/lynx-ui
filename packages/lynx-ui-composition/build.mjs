// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { existsSync } from 'node:fs'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { build } from 'esbuild'

const directories = await readdir('.')
const names = directories.filter(name => existsSync(resolve(name, 'index.js')))
  .sort()

const background = await readFile('shared/mount.background.js', 'utf8')
await mkdir('dist', { recursive: true })
await writeFile('dist/mount.background.js', background)
for (const name of names) {
  // A standalone script exposes just this module's named factories on the main thread.
  await build({
    stdin: {
      contents:
        `import * as api from './${name}/index.js'; Object.assign(globalThis, api)`,
      resolveDir: resolve('.'),
    },
    bundle: true,
    format: 'iife',
    outfile: `dist/${name}.js`,
  })
  const { outputFiles } = await build({
    entryPoints: [`${name}/example.js`],
    bundle: true,
    write: false,
    format: 'iife',
    outdir: 'dist',
    legalComments: 'none',
  })
  const source = ext => outputFiles.find(file => file.path.endsWith(ext)).text
  const worker = name === 'lazy-component' || name === 'deferred-component'
    ? `<script thread="background">\n${background}</script>\n`
    : ''
  await writeFile(
    `dist/${name}.lynxml`,
    `<!doctype lynx>
<lynx engine-version="4.2">
<style>
${source('.css')}</style>
<script thread="main">
${source('.js')}</script>
${worker}</lynx>
`,
  )
}
console.info(`Built ${names.length} compositions and examples`)
