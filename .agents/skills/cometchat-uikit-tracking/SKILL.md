---
name: cometchat-uikit-tracking
description: Preserve the tracking selectors and control metadata that embed-cometchat uses for shared CometChat UIKit components.
---

# CometChat UIKit host tracking contract

The TruLeague `embed-cometchat` host assigns Mixpanel names to UIKit controls. Inspect `src/utils/initializeControlIds.ts` in the host checkout when changing shared controls.

- Preserve selectors, roles and labels used by the host. For example, `cometchat-message-composer__send-button` maps to `send-message`, and `cometchat-action-sheet__item` identifies action-sheet items.
- Give new tracked shared controls a clear accessible purpose and a stable lowercase kebab-case `data-mixpanel-action` when the action means the same thing across hosts. For example, the chat header uses `chat-go-back`. Use it as the only Mixpanel attribute. The host preserves legacy event fields and supplies names to the UIKit controls it owns.
- Keep product-specific mappings and the active panel in the host. UIKit supplies markup metadata. The embed sends the event with the action name and panel.
- Run `node .githooks/check-mixpanel-tracking.mjs` with the UIKit changes staged. In a fresh checkout, activate it with `git config core.hooksPath .githooks`. Verify the event identity in an embed that uses the changed UIKit build.
