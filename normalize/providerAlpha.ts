import type { CanonicalMatch, MatchStatus } from "../types/match";
import type { UpstreamAdapter } from "./types";
import { resolveCanonicalTeamId } from "./teamIdentity";

const PROVIDER_ID = "provider-alpha";

/**
 * Fake upstream shape #1: a "scores feed" style payload. Snake_case keys, a
 * free-text `state` field, participants listed under `competitors`.
 * See fixtures/upstream-provider-alpha.match.json for a full example.
 *
 * This interface (and provider-beta's) is deliberately private to its own
 * adapter file: nothing outside normalize/ should ever import an upstream's
 * raw shape, or the point of normalizing would be lost.
 */
interface ProviderAlphaMatch {
  match_uid: string;
  competition: string;
  scheduled: string;
  state: string;
  best_of?: number;
  competitors: Array<{
    team_id: string;
    team_name: string;
    short: string;
    score: number;
  }>;
}

/**
 * provider-alpha's free-text `state` values, mapped to the canonical
 * MatchStatus enum. An unrecognized state falls back to "scheduled" rather
 * than throwing, on the assumption that a not-yet-started match is the
 * safest default; a production system would probably also log this case.
 */
const STATE_MAP: Record<string, MatchStatus> = {
  scheduled: "scheduled",
  in_progress: "live",
  complete: "final",
  delayed: "postponed",
  voided: "cancelled",
};

function isProviderAlphaMatch(raw: unknown): raw is ProviderAlphaMatch {
  if (typeof raw !== "object" || raw === null) return false;
  const r = raw as Record<string, unknown>;
  return (
    typeof r.match_uid === "string" &&
    typeof r.scheduled === "string" &&
    typeof r.state === "string" &&
    Array.isArray(r.competitors)
  );
}

export const providerAlphaAdapter: UpstreamAdapter = {
  id: PROVIDER_ID,
  canHandle: isProviderAlphaMatch,
  normalize(raw: unknown): CanonicalMatch {
    if (!isProviderAlphaMatch(raw)) {
      throw new TypeError("providerAlphaAdapter.normalize() called with a payload it does not recognize");
    }
    return {
      id: `${PROVIDER_ID}:${raw.match_uid}`,
      status: STATE_MAP[raw.state] ?? "scheduled",
      // Re-parsed rather than passed through, so every adapter emits the
      // same timestamp precision regardless of what the upstream sent.
      startTime: new Date(raw.scheduled).toISOString(),
      bestOf: raw.best_of ?? null,
      teams: raw.competitors.map((c) => ({
        teamId: resolveCanonicalTeamId(PROVIDER_ID, c.team_id),
        name: c.team_name,
        abbreviation: c.short,
        score: c.score,
      })),
      source: { provider: PROVIDER_ID, externalId: raw.match_uid },
    };
  },
};
