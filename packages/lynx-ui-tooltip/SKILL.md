# lynx-ui Tooltip Skill

Use Tooltip for short text anchored to a control. Use Popover for floating
menus, forms, and other interactive content.

Import Tooltip's parts from `@lynx-js/lynx-ui`. The trigger measures its
bounds. Keep the pressable control and positioner inside the same trigger and
let the control change `show`.

```tsx
import { useState } from '@lynx-js/react'
import {
  Button,
  TooltipContent,
  TooltipPositioner,
  TooltipRoot,
  TooltipTrigger,
} from '@lynx-js/lynx-ui'

function PrivacyHint() {
  const [show, setShow] = useState(false)
  return (
    <TooltipRoot show={show}>
      <TooltipTrigger>
        <Button onClick={() => setShow(value => !value)}>
          <text>Who can see this?</text>
        </Button>
        <TooltipPositioner placement='bottom' placementOffset={8} autoAdjust='shift'>
          <TooltipContent>
            <text>Only you can see this.</text>
          </TooltipContent>
        </TooltipPositioner>
      </TooltipTrigger>
    </TooltipRoot>
  )
}
```

- Place `TooltipArrow` inside the content and match its fill to the content
  surface. The arrow points back to the trigger as the tooltip shifts.
- Use `autoAdjust='shift'` to bring the hint into view near an edge. Use
  `autoAdjust='size'` when a longer hint needs to wrap.
- Set `enableRTL` on `TooltipRoot` to mirror horizontal alignment and offsets.
  Set the content direction with CSS on the outer container.
- For motion, render `TooltipMotionContent` in place of `TooltipContent`.
  Keep the root and positioner mounted while setting `show` to `false` so
  the exit animation can finish.

## Prompt Formula

> Add a Tooltip to [control] with the hint [text]. Let the control update
> caller-owned `show` state. Use [placement] with [offset] and [no adjustment,
> shift, or size]. If the hint needs [entry and exit motion], keep the root
> and positioner mounted through the exit animation.
