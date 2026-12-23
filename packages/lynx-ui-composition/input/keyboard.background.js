// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

// The native keyboard notification is delivered by GlobalEventEmitter on BTS.
const keyboardPage = LynxRuntime.bindPage()
keyboardPage.onGlobalEvent('keyboardstatuschanged', (status, height) => {
  keyboardPage.sendMessage('lynx-ui.keyboard', {
    height: status === 'on' ? height : 0,
  })
})
