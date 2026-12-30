import { execFileSync } from "node:child_process";

const genericName = /^(?:button|btn|control|div|element|input|link|item|unknown|todo|placeholder)(?:[-_ ]*\d+)?$|^\d+$/i;
const actionAttribute = "data-mixpanel-action";

function git(...args) {
  return execFileSync("git", args, { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
}

function stagedSources() {
  const entries = git("diff", "--cached", "--find-renames", "--name-status", "--diff-filter=AMR", "-z").split("\0");
  const sources = [];

  for (let index = 0; index < entries.length - 1;) {
    const status = entries[index++];
    const previous = entries[index++];
    const path = status.startsWith("R") ? entries[index++] : previous;
    if (inScope(path)) sources.push({ path, previous: status === "A" ? null : previous });
  }

  return sources;
}

function named(value) {
  return Boolean(value && !genericName.test(value.trim()) && value.trim());
}

function compare(path, previous, current) {
  const available = new Set(previous);
  const changed = current.filter((control) => {
    const original = [...available].find(
      (candidate) => candidate.anchor === control.anchor && candidate.name === control.name
    );
    if (!original) return true;
    available.delete(original);
    return false;
  });

  for (const control of changed) {
    if (control.explicit && named(control.name)) {
      const sameEvent = [...available].find(
        (candidate) => candidate.explicit && candidate.name === control.name
      );
      if (sameEvent) {
        available.delete(sameEvent);
        continue;
      }
    }

    const original = [...available].find((candidate) => candidate.anchor === control.anchor);
    if (original) available.delete(original);

    if (original && named(original.name) && original.name !== control.name) {
      console.error(path + ":" + control.line + " Preserve the existing Mixpanel identifier " + original.name + ".");
      process.exitCode = 1;
    } else if (control.required !== false && !named(control.name)) {
      console.error(path + ":" + control.line + " Add a descriptive Mixpanel identifier for " + control.label + ".");
      process.exitCode = 1;
    }
  }
}

function normalize(value) {
  return (value || "").replace(/\s+/g, " ").trim();
}

import ts from "typescript";

function readSource(path, source, visit) {
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);
  function walk(node) {
    visit(node, file);
    ts.forEachChild(node, walk);
  }
  walk(file);
}

function text(value) {
  if (value && ts.isJsxExpression(value)) value = value.expression;
  if (!value || /^(undefined|null|false|true)$/.test(value.getText())) return "";
  return ts.isStringLiteralLike(value) ? value.text : value.getText();
}

function line(file, node) {
  return file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1;
}
function jsxControl(node) {
  if (!ts.isJsxSelfClosingElement(node) && !ts.isJsxOpeningElement(node)) return;
  const attributes = new Map();
  for (const attr of node.attributes.properties) {
    if (ts.isJsxAttribute(attr)) attributes.set(attr.name.getText(), text(attr.initializer));
  }
  return { tag: node.tagName.getText(), attributes };
}
const hostClasses = new Set([
  "cometchat-action-sheet__item",
  "cometchat-message-composer__send-button",
  "cometchat-message-composer__voice-recording-button",
  "cometchat-message-composer__secondary-button-view-attachment-button",
  "cometchat-message-composer__emoji-keyboard-button",
  "cometchat-message-composer__auxilary-button-view-sticker-button",
  "cometchat-message-composer__clipboard-preview-cancel",
  "cometchat-polls-bubble__option-item",
  "cometchat-sticker-keyboard__list-item-button",
  "cometchat-emoji-keyboard__list-item",
  "cometchat-create-poll__body-options-add-button",
  "cometchat-create-poll__body-option-remove-button",
  "cometchat-create-poll__button",
  "cometchat-list-item",
]);

function inScope(path) {
  return path.startsWith("src/") && path.endsWith(".tsx");
}

function collect(path, source, checkAttributes = false) {
  const records = [];
  readSource(path, source, (node, file) => {
    const control = jsxControl(node);
    if (!control) return;
    const { tag, attributes } = control;
    if (checkAttributes) {
      for (const legacy of ["data-analytics-action", "data-control-name"]) {
        if (attributes.has(legacy)) {
          console.error(path + ":" + line(file, node) + " Use " + actionAttribute + " in place of " + legacy + ".");
          process.exitCode = 1;
        }
      }
    }
    const classes = (attributes.get("className") || "").match(/[\w-]+/g) || [];
    const selectors = classes.filter((part) => hostClasses.has(part));
    const marker = attributes.get("data-control-name") || attributes.get("data-analytics-action");
    if (!selectors.length && !marker && !attributes.has("className") && !attributes.has("onClick") && !attributes.has(actionAttribute)) return;
    const handler = attributes.get("onClick") || attributes.get("onKeyDown") || attributes.get("type") || "";
    const anchor = [tag, normalize(handler), attributes.get("role") || "", normalize(attributes.get("aria-label"))].join("|");
    const token = selectors.concat(marker || []).join(" / ");
    records.push({ anchor, name: token, required: false, label: tag, line: line(file, node) });
    const action = attributes.get(actionAttribute) || "";
    const attribute = node.attributes.properties.find(
      (item) => ts.isJsxAttribute(item) && item.name.getText() === actionAttribute,
    );
    const value = attribute?.initializer;
    const expression = value && ts.isJsxExpression(value) ? value.expression : value;
    const valid = action && (!ts.isStringLiteralLike(expression) || /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(action));
    const ownsAction = attributes.has("onClick") && !/^(?:props\.)?onClick$/.test(handler);
    records.push({
      anchor: actionAttribute + "|" + anchor,
      name: valid ? action : "",
      required: Boolean(selectors.length || marker || ownsAction || attribute),
      label: actionAttribute + " on " + tag,
      line: line(file, node),
    });
  });
  return records;
}

try {
  for (const { path, previous } of stagedSources()) {
    const before = previous ? collect(previous, git("show", "HEAD:" + previous)) : [];
    const after = collect(path, git("show", ":" + path), true);
    compare(path, before, after);
  }
} catch (error) {
  console.error("Unable to check staged Mixpanel tracking. " + error.message);
  process.exitCode = 1;
}
