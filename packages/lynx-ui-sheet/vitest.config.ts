// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { vitestBaseConfig } from '../../tools/configs/vitestBaseConfig'

function enableMotionCallablesPlugin() {
  return {
    name: 'lynx-ui-sheet-enable-motion-callables',
    enforce: 'pre' as const,
    transform(code: string, id: string) {
      if (
        id.includes('@lynx-js/motion/dist/mini/core/spring.js')
        || id.includes('@lynx-js/motion/dist/mini/core/easings.js')
      ) {
        return code.replaceAll('if (__MAIN_THREAD__)', 'if (true)')
      }
      return undefined
    },
  }
}

export default vitestBaseConfig({
  root: import.meta.dirname,
  name: 'lynx-ui-sheet',
  config: {
    plugins: [enableMotionCallablesPlugin()],
    test: {
      server: {
        deps: {
          inline: ['@lynx-js/motion', '@lynx-js/gesture-runtime'],
        },
      },
    },
  },
})
