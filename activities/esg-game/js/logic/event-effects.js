// Applies the declarative effects attached to a drawn event. Both the round
// resolver and the event card consume this same list, so a new effect kind
// cannot be settled without also being visible in the UI.

const RESOURCES = new Set(["sheep", "sp"]);

function assertEffect(effect) {
  if (!effect || typeof effect.kind !== "string") {
    throw new Error("Event effect is missing a kind");
  }
}

function matchesWhen(effect, state, player) {
  if (!effect.when) return true;
  if (effect.when.action) {
    return state.currentRound.actions[player.id] === effect.when.action;
  }
  if (effect.when.minSheep !== undefined) {
    return player.sheep >= effect.when.minSheep;
  }
  throw new Error(`Unsupported event condition for ${effect.kind}`);
}

export function applyEventEffects(state, event) {
  if (!Array.isArray(event?.effects)) {
    throw new Error(`Event ${event?.id || "(unknown)"} has no effect list`);
  }

  let healthDelta = 0;

  for (const effect of event.effects) {
    assertEffect(effect);

    switch (effect.kind) {
      case "pastureHealth":
        healthDelta += effect.delta || 0;
        break;

      case "actionBonusHealth": {
        const matching = state.players.filter(
          (player) => state.currentRound.actions[player.id] === effect.action,
        ).length;
        healthDelta += (effect.delta || 0) * matching;
        break;
      }

      case "factionResource": {
        if (!RESOURCES.has(effect.resource)) {
          throw new Error(`Unsupported event resource: ${effect.resource}`);
        }
        for (const player of state.players) {
          if (effect.immune?.includes(player.id)) continue;
          if (!matchesWhen(effect, state, player)) continue;
          player[effect.resource] += effect.delta || 0;
        }
        break;
      }

      case "banExpand":
        state.global.banExpandRounds = effect.rounds || 1;
        break;

      case "factionSp":
        for (const factionId of effect.factions || []) {
          const player = state.players.find((item) => item.id === factionId);
          if (player) player.sp += effect.delta || 0;
        }
        break;

      default:
        throw new Error(`Unsupported event effect kind: ${effect.kind}`);
    }
  }

  for (const player of state.players) {
    if (player.sheep < 0) player.sheep = 0;
  }

  return healthDelta;
}
