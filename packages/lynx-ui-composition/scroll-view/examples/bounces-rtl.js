// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import '../../../../apps/examples/ScrollView/shared/BounceTag/index.css'
import '../../../../apps/examples/ScrollView/shared/CircleCard/index.css'
import '../../../../apps/examples/ScrollView/shared/base.css'
import '../../../../apps/examples/ScrollView/BouncesRTL/index.css'
import { bouncingCards } from './shared/demo.js'
import { example } from '../../shared/example.js'

example(root => bouncingCards(root, true))
