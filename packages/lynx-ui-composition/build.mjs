// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { existsSync } from 'node:fs'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { basename, resolve } from 'node:path'

import { build } from 'esbuild'
import postcss from 'postcss'
import tailwind from 'tailwindcss'
import loadConfig from 'tailwindcss/loadConfig.js'

const directories = await readdir('.')
const names = directories.filter(name => existsSync(resolve(name, 'index.js')))
  .sort()

const runtime = '@lynx-js/lynx-runtime'
const { version } = JSON.parse(
  await readFile(
    new URL(import.meta.resolve(runtime + '/package.json')),
    'utf8',
  ),
)
async function inline(thread) {
  const id = runtime + '/iife/' + thread
  const source = await readFile(new URL(import.meta.resolve(id)), 'utf8')
  return `// BEGIN ${id} (${version})
${source}
// END ${id}`
}
const main = await inline('mts')
const background = await inline('bts') + '\n'
const mount = await readFile('shared/mount.background.js', 'utf8')
const keyboard = await readFile('input/keyboard.background.js', 'utf8')
await mkdir('dist', { recursive: true })
await writeFile('dist/mount.background.js', background + mount)
for (const name of names) {
  // A standalone script exposes just this module's named factories on the main thread.
  const { metafile } = await build({
    metafile: true,
    stdin: {
      contents:
        `import * as api from './${name}/index.js'; Object.assign(globalThis, api)`,
      resolveDir: resolve('.'),
    },
    bundle: true,
    format: 'iife',
    // Standalone factories may also be concatenated into the same classic script.
    banner: {
      js: `if (typeof LynxRuntime === 'undefined') {
${main}
}`,
    },
    outfile: `dist/${name}.js`,
  })
  for (const path of Object.keys(metafile.inputs)) {
    if (path.split('/').includes('examples')) {
      throw new Error(name + ' must work without example module ' + path)
    }
  }
}

const pages = {}
for (const name of [...names, 'shared']) {
  const folder = name + '/examples'
  const files = await readdir(folder, { withFileTypes: true })
  const prefix = name === 'shared' ? 'common' : name
  for (const file of files) {
    if (!file.isFile() || !file.name.endsWith('.js')) continue
    const entry = basename(file.name, '.js')
    const id = entry === 'basic' ? prefix : prefix + '-' + entry
    if (pages[id]) throw new Error('Duplicate example ' + id)
    pages[id] = './' + folder + '/' + file.name
  }
  if (name !== 'shared' && !pages[name]) {
    throw new Error('Missing primary example in ' + folder)
  }
}

const examplesRoot = resolve('../../apps/examples')
const tailwindConfigs = new Map()
for (const component of await readdir(examplesRoot)) {
  const name = component.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
  tailwindConfigs.set(
    name,
    resolve(examplesRoot, component, 'tailwind.config.ts'),
  )
}

const { outputFiles, metafile } = await build({
  entryPoints: pages,
  bundle: true,
  write: false,
  format: 'iife',
  outdir: 'dist',
  legalComments: 'none',
  target: 'es2017',
  metafile: true,
})
for (const source of Object.keys(metafile.inputs)) {
  if (/\.[jt]sx$/.test(source) || source.includes('@lynx-js/react/')) {
    throw new Error('Use a Composition example entry instead of ' + source)
  }
}
const sources = new Map(outputFiles.map(file => [file.path, file.text]))
for (const [name, entry] of Object.entries(pages)) {
  const source = ext => sources.get(resolve('dist', name + ext)) ?? ''
  let styles = source('.css')
  const folder = resolve(entry, '..', '..')
  const component = basename(folder)
  const inputs = metafile.outputs['dist/' + name + '.js'].inputs
  if (component !== 'shared' && !(component + '/index.js' in inputs)) {
    throw new Error(entry + ' must use the ' + component + ' composition')
  }
  if (styles.includes('@tailwind ')) {
    const config = loadConfig(tailwindConfigs.get(component))
    // Basic pages use their own CSS. Keep their class names out of the
    // Tailwind utility scan for the other pages.
    config.content = [
      resolve(folder, 'examples/*.js'),
      '!' + resolve(folder, 'examples/basic.js'),
      resolve(folder, 'examples/shared/**/*.js'),
    ]
    const compiled = await postcss([tailwind(config)]).process(styles, {
      from: undefined,
    })
    styles = compiled.css
  }
  // The primary pages define their own layout. Other pages inherit the
  // defaults of the corresponding ReactLynx examples.
  if (basename(entry) !== 'basic.js') {
    const horizontal = name === 'feed-list-horizontal'
      || name === 'feed-list-horizontal-rtl'
    const linear = component === 'sheet'
      ? '.surface-row,.launcher { display:linear; linear-orientation:vertical; }\n'
      : ''
    styles = 'view { flex-direction: ' + (horizontal ? 'row' : 'column')
      + '; }\n'
      + linear + styles
  }
  const script = source('.js')
  if (!script) throw new Error('No script for ' + name)
  const handlers = (script.includes('lynx-ui.mount') ? mount : '')
    + (script.includes('lynx-ui.keyboard') ? keyboard : '')
  const worker = handlers
    ? `<script thread="background">\n${background}${handlers}</script>\n`
    : ''
  await writeFile(
    `dist/${name}.lynxml`,
    `<!doctype lynx>
<lynx engine-version="4.2" config='{"syncXElementRegistry":true}'>
<style>
${styles}</style>
<script thread="main">
${main}
${script}</script>
${worker}</lynx>
`,
  )
}
console.info(
  `Built ${names.length} compositions and ${
    Object.keys(pages).length
  } examples`,
)
