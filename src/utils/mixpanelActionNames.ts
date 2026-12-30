export type ChatMenuScope = "chat" | "message" | "conversation" | "group-member";

const menuActions = new Map<string, string>([
  ["edit", "open-edit-message"],
  ["reply", "reply-to-message"],
  ["replyInThread", "open-message-thread"],
  ["react", "open-message-reactions"],
  ["messageInformation", "view-message-info"],
  ["copy", "copy-message"],
  ["sendMessagePrivately", "direct-message"],
  ["replyMessagePrivately", "direct-message"],
  ["message_privately", "direct-message"],
  ["flag_message", "open-flag-message"],
  ["pin_message", "pin-content"],
  ["unpin_message", "unpin-content"],
  ["save_message", "save-response"],
  ["saved_message", "remove-saved-response"],
  ["share_message", "share-message"],
  ["markAsUnread", "mark-conversation-unread"],
  ["kick", "open-remove-group-member"],
  ["ban", "open-ban-group-member"],
  ["changeScope", "open-group-member-role-picker"],
]);

const attachmentActions = new Map<string, string>([
  ["image", "attach-image"],
  ["video", "attach-video"],
  ["audio", "attach-audio"],
  ["file", "attach-files"],
  ["poll", "open-create-poll"],
  ["polls", "open-create-poll"],
  ["extension_poll", "open-create-poll"],
  ["document", "create-collaborative-document"],
  ["collaborative-document", "create-collaborative-document"],
  ["whiteboard", "create-collaborative-whiteboard"],
  ["collaborative-whiteboard", "create-collaborative-whiteboard"],
]);

export function getChatMenuAction(id?: string, scope: ChatMenuScope = "chat"): string {
  if (id === "delete") {
    if (scope === "conversation") return "open-delete-conversation";
    if (scope === "message") return "open-delete-message";
    return "open-delete-chat-item";
  }
  return menuActions.get(id ?? "") ?? "select-chat-menu-option";
}

export function getAttachmentAction(id?: string): string {
  return attachmentActions.get(id ?? "") ?? "select-chat-attachment-option";
}
