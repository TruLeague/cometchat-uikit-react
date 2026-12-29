---
name: cometchat-uikit-tracking
description: Preserve the tracking selectors and control metadata that embed-cometchat uses for shared CometChat UIKit components.
---

# CometChat UIKit host tracking contract

The TruLeague `embed-cometchat` host assigns Mixpanel names to UIKit controls. Inspect `src/utils/initializeControlIds.ts` in the host checkout when changing shared controls.

- Preserve selectors, roles, labels, and explicit control-name attributes used by the host. For example, `cometchat-message-composer__send-button` maps to `send-message`, and `cometchat-action-sheet__item` identifies action-sheet items.
- Give new shared controls a clear accessible purpose. Put product-specific mappings in the host and confirm the action’s purpose if it remains unclear.
- Run `node .githooks/check-mixpanel-tracking.mjs` with the UIKit changes staged. In a fresh checkout, activate it with `git config core.hooksPath .githooks`. Verify the event identity in an embed that uses the changed UIKit build.
