// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/ScrollCoordinator/shared/base.css'
import { collectionPager, storyList } from './shared/demo.js'
import { sections } from '../../../../apps/examples/ScrollCoordinator/shared/data.ts'
import { example } from '../../shared/example.js'

example(root => {
  const pages = sections.map((_, i) => storyList('collection-list-' + i))
  return collectionPager(root, 'Coordinated pages', sections, pages)
})
