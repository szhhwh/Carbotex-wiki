// Vite plugin that injects the generated English activity messages into the
// HTML that is served in development and written at build time.
//
// The source HTML only contains empty data-i18n hooks, so the dictionary stays
// the single authored copy of the text.

import { readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { fillActivityMessages } from "./activity-html.mjs";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const MESSAGES_PATH = join(ROOT, "activities", "activity-messages.en.json");

let cache = null;

function loadMessages() {
  if (!cache) {
    try {
      cache = JSON.parse(readFileSync(MESSAGES_PATH, "utf8"));
    } catch (error) {
      throw new Error(
        `[activity-i18n] Cannot read ${relative(ROOT, MESSAGES_PATH)}. Run "yarn i18n:sync". (${error.message})`,
      );
    }
  }
  return cache;
}

function activityPath(context) {
  if (context.filename) {
    return relative(ROOT, context.filename).split("\\").join("/");
  }
  return (context.path || "").replace(/^\/+/, "");
}

export default function activityI18n() {
  return {
    name: "activity-i18n",
    transformIndexHtml: {
      order: "pre",
      handler(html, context) {
        const messages = loadMessages()[activityPath(context)];
        return messages ? fillActivityMessages(html, messages) : html;
      },
    },
    configureServer(server) {
      const invalidate = (file) => {
        if (file.endsWith("activity-messages.en.json")) cache = null;
      };
      server.watcher.on("change", invalidate);
      server.watcher.on("add", invalidate);
      server.watcher.on("unlink", invalidate);
    },
  };
}
