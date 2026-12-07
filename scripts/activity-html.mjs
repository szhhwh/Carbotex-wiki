// HTML-side helpers for activity translations.
//
// The activity dictionaries are the only authored copy of the text. The HTML
// keeps empty `data-i18n` hooks; Vite fills them at serve/build time, and the
// runtime fills them for live locale changes.

import { parse } from "parse5";

function escapeText(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeAttribute(value) {
  return escapeText(value).replace(/"/g, "&quot;");
}

function* walk(node) {
  yield node;
  for (const child of node.childNodes ?? []) yield* walk(child);
}

function findAttribute(node, name) {
  return node.attrs?.find((attribute) => attribute.name === name);
}

function attributeValueRange(html, location, name) {
  const attribute = location.attrs?.[name];
  if (!attribute) return null;

  const equal = html.indexOf("=", attribute.startOffset);
  if (equal === -1 || equal >= attribute.endOffset) return null;

  let start = equal + 1;
  while (start < attribute.endOffset && /\s/.test(html[start])) start += 1;

  const quote = html[start];
  if (quote === '"' || quote === "'") {
    const end = html.indexOf(quote, start + 1);
    if (end === -1 || end > attribute.endOffset) return null;
    return { start: start + 1, end };
  }

  let end = start;
  while (end < attribute.endOffset && !/[\s>]/.test(html[end])) end += 1;
  return { start, end };
}

function startTagInsertOffset(html, location) {
  let index = location.startTag.endOffset - 1;
  while (index > location.startTag.startOffset && /\s/.test(html[index])) {
    index -= 1;
  }
  if (html[index] !== ">") return location.startTag.endOffset;
  if (html[index - 1] === "/") return index - 1;
  return index;
}

function applyEdits(html, edits) {
  let output = html;
  for (const edit of [...edits].sort((a, b) => b.start - a.start)) {
    output = output.slice(0, edit.start) + edit.text + output.slice(edit.end);
  }
  return output;
}

function transform(html, messages, { fill }) {
  const document = parse(html, { sourceCodeLocationInfo: true });
  const edits = [];
  const changed = [];

  for (const node of walk(document)) {
    const textKey = findAttribute(node, "data-i18n")?.value;
    const htmlKey = findAttribute(node, "data-i18n-html")?.value;
    const attributeSpec = findAttribute(node, "data-i18n-attr")?.value;
    if (!textKey && !htmlKey && !attributeSpec) continue;

    const location = node.sourceCodeLocation;
    if (!location) continue;

    if (textKey || htmlKey) {
      const key = textKey ?? htmlKey;
      const expected = messages[key];
      if (expected === undefined) {
        throw new Error(`No English message for "${key}"`);
      }
      if (!location.endTag) {
        throw new Error(`<${node.tagName}> with "${key}" has no closing tag`);
      }

      const start = location.startTag.endOffset;
      const end = location.endTag.startOffset;
      const current = html.slice(start, end);

      if (fill) {
        const text = textKey ? escapeText(expected) : expected;
        edits.push({ start, end, text });
        changed.push(key);
      } else if (current.trim() !== "") {
        edits.push({ start, end, text: "" });
        changed.push(key);
      }
    }

    if (attributeSpec) {
      const missingAttributes = [];
      for (const pair of attributeSpec.split(",")) {
        const parts = pair.split(":");
        if (parts.length !== 2) {
          throw new Error(`Invalid data-i18n-attr entry "${pair}"`);
        }
        const [rawName, key] = parts.map((part) => part.trim());
        if (!rawName || !key) {
          throw new Error(`Invalid data-i18n-attr entry "${pair}"`);
        }

        const expected = messages[key];
        if (expected === undefined) {
          throw new Error(`No English message for "${key}"`);
        }

        const name = rawName.toLowerCase();
        const attribute = findAttribute(node, name);
        if (attribute) {
          const range = attributeValueRange(html, location, name);
          if (!range) {
            throw new Error(
              `Cannot locate the value of "${name}" for "${key}"`,
            );
          }
          if (fill) {
            edits.push({ ...range, text: escapeAttribute(expected) });
            changed.push(key);
          } else {
            const attributeLocation = location.attrs[name];
            let start = attributeLocation.startOffset;
            while (
              start > location.startTag.startOffset &&
              /\s/.test(html[start - 1])
            ) {
              start -= 1;
            }
            edits.push({
              start,
              end: attributeLocation.endOffset,
              text: "",
            });
            changed.push(key);
          }
        } else if (fill) {
          missingAttributes.push({ name, key, expected });
        }
      }

      if (fill && missingAttributes.length) {
        const insertAt = startTagInsertOffset(html, location);
        edits.push({
          start: insertAt,
          end: insertAt,
          text: missingAttributes
            .map(
              ({ name, expected }) => ` ${name}="${escapeAttribute(expected)}"`,
            )
            .join(""),
        });
        changed.push(...missingAttributes.map(({ key }) => key));
      }
    }
  }

  const sorted = [...edits].sort((a, b) => a.start - b.start || a.end - b.end);
  for (let index = 1; index < sorted.length; index += 1) {
    if (sorted[index].start < sorted[index - 1].end) {
      throw new Error("Overlapping data-i18n hooks are not supported");
    }
  }

  return { html: applyEdits(html, edits), changed };
}

export function fillActivityMessages(html, messages) {
  return transform(html, messages, { fill: true }).html;
}

export function stripActivityMessages(html, messages) {
  return transform(html, messages, { fill: false });
}

export function validateFilledActivityMessages(html, messages) {
  const document = parse(html);
  const problems = [];

  for (const node of walk(document)) {
    const textKey = findAttribute(node, "data-i18n")?.value;
    const htmlKey = findAttribute(node, "data-i18n-html")?.value;
    const attributeSpec = findAttribute(node, "data-i18n-attr")?.value;
    if (!textKey && !htmlKey && !attributeSpec) continue;

    if (textKey) {
      const expected = messages[textKey];
      if (expected === undefined) {
        problems.push(`no English message for "${textKey}"`);
      } else if (
        expected.trim() !== "" &&
        (node.childNodes ?? [])
          .map((child) => child.value ?? "")
          .join("")
          .trim() === ""
      ) {
        problems.push(`"${textKey}" was not filled`);
      }
    }

    if (htmlKey) {
      const expected = messages[htmlKey];
      if (expected === undefined) {
        problems.push(`no English message for "${htmlKey}"`);
      } else if (
        expected.trim() !== "" &&
        !(node.childNodes ?? []).some(
          (child) => child.tagName || (child.value ?? "").trim() !== "",
        )
      ) {
        problems.push(`"${htmlKey}" was not filled`);
      }
    }

    if (attributeSpec) {
      for (const pair of attributeSpec.split(",")) {
        const parts = pair.split(":");
        if (parts.length !== 2) {
          problems.push(`invalid data-i18n-attr entry "${pair}"`);
          continue;
        }
        const [rawName, key] = parts.map((part) => part.trim());
        if (!rawName || !key) {
          problems.push(`invalid data-i18n-attr entry "${pair}"`);
          continue;
        }
        const expected = messages[key];
        if (expected === undefined) {
          problems.push(`no English message for "${key}"`);
          continue;
        }
        if (expected.trim() === "") continue;
        const attribute = findAttribute(node, rawName.toLowerCase());
        if (!attribute || attribute.value === "") {
          problems.push(`attribute "${rawName}" for "${key}" was not filled`);
        }
      }
    }
  }

  return problems;
}
