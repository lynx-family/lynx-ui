// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/Sheet/shared/base.css'
import '../../../../apps/examples/Sheet/shared/surfaces.css'
import '../../../../apps/examples/Sheet/shared/foldable.css'
import { article } from './shared/article.js'
import { surfaceAction } from './shared/surface.js'
import { text, view } from '../../shared/elements.js'
import { example } from '../../shared/example.js'

example(root => {
  return article(
    root,
    open =>
      view(
        'article-launcher',
        text('surface-title', 'Sample article'),
        view(
          'surface-controls',
          surfaceAction('Inset the sheet', () => open('sheet')),
          surfaceAction('Inset the content', () => open('content')),
          surfaceAction('Inset the close button', () => open('close')),
        ),
      ),
  )
})
