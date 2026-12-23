// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { dialogParts } from '../../examples/shared/dialog-example.js'
import { example } from '../../shared/example.js'
import { createDialog } from '../index.js'

example(root => createDialog(root, dialogParts(root)))
