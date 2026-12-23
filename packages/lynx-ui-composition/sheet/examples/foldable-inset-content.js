// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Sheet/shared/TriggerButton/index.css'
import '../../../../apps/examples/Sheet/shared/base.css'
import '../../../../apps/examples/Sheet/shared/surfaces.css'
import '../../../../apps/examples/Sheet/shared/foldable.css'
import { article } from './shared/article.js'
import { trigger } from './shared/demo.js'
import { example } from '../../shared/example.js'

example(root => {
  return article(root, open => trigger('Open sheet', () => open('content')))
})
