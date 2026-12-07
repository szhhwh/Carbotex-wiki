// Generates the English message JSON used to fill activity HTML, and keeps the
// HTML free of a second hand-maintained copy of that text.
//
// Usage:
//   node scripts/activity-i18n.mjs --emit   # write the generated JSON
//   node scripts/activity-i18n.mjs --sync   # write JSON and strip static text
//   node scripts/activity-i18n.mjs --check  # verify JSON and empty HTML hooks

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  fillActivityMessages,
  stripActivityMessages,
  validateFilledActivityMessages,
} from "./activity-html.mjs";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const MESSAGES_PATH = join(ROOT, "activities", "activity-messages.en.json");

const ACTIVITIES = [
  {
    html: "activities/dna/index.html",
    module: "activities/dna/js/i18n.js",
    exportName: "DNA_MESSAGES",
  },
  {
    html: "activities/esg-game/index.html",
    module: "activities/esg-game/js/i18n.js",
    exportName: "ESG_MESSAGES",
  },
  {
    html: "activities/fermentation-map/index.html",
    module: "activities/fermentation-map/js/i18n.js",
    exportName: "MAP_MESSAGES",
  },
];

async function loadEnglishMessages() {
  const messages = {};
  for (const activity of ACTIVITIES) {
    const module = await import(
      pathToFileURL(join(ROOT, activity.module)).href
    );
    const english = module[activity.exportName]?.en;
    if (!english) {
      throw new Error(
        `${activity.module} does not export ${activity.exportName}.en`,
      );
    }
    messages[activity.html] = english;
  }
  return messages;
}

function serialize(messages) {
  return `${JSON.stringify(messages, null, 2)}\n`;
}

function emitMessages(messages) {
  writeFileSync(MESSAGES_PATH, serialize(messages));
  console.log("✓ Wrote activities/activity-messages.en.json");
}

function checkMessages(messages) {
  if (!existsSync(MESSAGES_PATH)) {
    console.error(
      "✗ activities/activity-messages.en.json is missing; run yarn i18n:sync",
    );
    return 1;
  }
  if (readFileSync(MESSAGES_PATH, "utf8") !== serialize(messages)) {
    console.error(
      "✗ activities/activity-messages.en.json is stale; run yarn i18n:sync",
    );
    return 1;
  }
  return 0;
}

function stripHtml(messages, { write }) {
  let failures = 0;

  for (const activity of ACTIVITIES) {
    const file = join(ROOT, activity.html);
    const html = readFileSync(file, "utf8");
    const { html: stripped, changed } = stripActivityMessages(
      html,
      messages[activity.html],
    );
    if (!changed.length) continue;

    if (write) {
      writeFileSync(file, stripped);
      console.log(
        `✓ ${activity.html}: removed static text for ${changed.join(", ")}`,
      );
    } else {
      failures += changed.length;
      console.error(
        `✗ ${activity.html}: static text remains for ${changed.join(", ")}`,
      );
    }
  }

  return failures;
}

function checkFilledHtml(messages) {
  let failures = 0;

  for (const activity of ACTIVITIES) {
    const html = readFileSync(join(ROOT, activity.html), "utf8");
    const filled = fillActivityMessages(html, messages[activity.html]);
    for (const problem of validateFilledActivityMessages(
      filled,
      messages[activity.html],
    )) {
      failures += 1;
      console.error(`✗ ${activity.html}: ${problem}`);
    }
  }

  return failures;
}

const args = new Set(process.argv.slice(2));
const emitOnly = args.has("--emit");
const sync = args.has("--sync");
const check = args.has("--check") || (!emitOnly && !sync);
const messages = await loadEnglishMessages();

if (check) {
  const failures =
    checkMessages(messages) +
    stripHtml(messages, { write: false }) +
    checkFilledHtml(messages);
  if (failures) {
    console.error(
      `\n${failures} issue(s). Run "yarn i18n:sync" to regenerate the message JSON and remove static text.`,
    );
    process.exit(1);
  }
  console.log("Activity messages and HTML fallbacks are in sync.");
} else {
  emitMessages(messages);
  if (sync) stripHtml(messages, { write: true });
}
