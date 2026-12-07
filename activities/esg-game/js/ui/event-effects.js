import { actionLabel, factionName, t } from "../i18n.js";

const signed = (value) => (value > 0 ? `+${value}` : String(value));
const toneFor = (value) =>
  value > 0 ? "positive" : value < 0 ? "negative" : "neutral";

function resourceLabel(resource) {
  return t(`esg.effect.resource.${resource}`);
}

function addImmuneChip(chips, effect, seen) {
  if (!effect.immune?.length) return;
  for (const factionId of effect.immune) {
    const key = `${effect.resource}:${factionId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const textKey =
      effect.resource === "sheep"
        ? "esg.effect.immuneSheep"
        : effect.resource === "sp"
          ? "esg.effect.immuneSp"
          : "esg.effect.immune";
    chips.push({
      text: t(textKey, { factions: factionName(factionId) }),
      tone: "neutral",
    });
  }
}

// Turns the same declarative effect list used by GameRules into display chips.
// The switch is intentionally exhaustive: an unknown kind must fail loudly
// instead of producing an empty effect row.
export function describeEffects(event) {
  const chips = [];
  const immuneSeen = new Set();

  for (const effect of event.effects || []) {
    switch (effect.kind) {
      case "pastureHealth":
        chips.push({
          text: t("esg.effect.health", { value: signed(effect.delta) }),
          tone: toneFor(effect.delta),
        });
        break;

      case "actionBonusHealth":
        chips.push({
          text: t("esg.effect.actionBonusHealth", {
            action: actionLabel(effect.action),
            value: signed(effect.delta),
          }),
          tone: toneFor(effect.delta),
        });
        break;

      case "factionResource": {
        let text;
        if (effect.when?.action === "expand" && effect.resource === "sheep") {
          text = t("esg.effect.expandExtraSheep", {
            action: actionLabel("expand"),
            value: signed(effect.delta),
          });
        } else if (
          effect.when?.action === "maintain" &&
          effect.resource === "sp"
        ) {
          text = t("esg.effect.maintainSp", {
            action: actionLabel("maintain"),
            value: signed(effect.delta),
          });
        } else if (effect.when?.minSheep !== undefined) {
          text = t("esg.effect.minHerdSheep", {
            threshold: effect.when.minSheep,
            value: signed(effect.delta),
          });
        } else if (effect.when?.action) {
          text = t("esg.effect.actionResource", {
            action: actionLabel(effect.when.action),
            value: signed(effect.delta),
            resource: resourceLabel(effect.resource),
          });
        } else {
          text = t(`esg.effect.${effect.resource}`, {
            value: signed(effect.delta),
          });
        }
        chips.push({ text, tone: toneFor(effect.delta) });
        addImmuneChip(chips, effect, immuneSeen);
        break;
      }

      case "banExpand":
        chips.push({ text: t("esg.effect.banExpand"), tone: "negative" });
        break;

      case "factionSp":
        chips.push({
          text: t("esg.effect.factionSp", {
            factions: effect.factions.map(factionName).join(", "),
            value: signed(effect.delta),
          }),
          tone: toneFor(effect.delta),
        });
        break;

      default:
        throw new Error(`Unsupported event effect kind: ${effect.kind}`);
    }
  }

  return chips;
}
