// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/FeedList/shared/BounceTag/index.css'
import '../../../../apps/examples/FeedList/shared/FeedCardHorizontal/index.css'
import '../../../../apps/examples/FeedList/shared/horizontal-base.css'
import '../../../../apps/examples/FeedList/HorizontalRTL/index.css'
import { example } from '../../shared/example.js'
import { horizontalFeed } from '../demo.js'

example(root => horizontalFeed(root, true))
