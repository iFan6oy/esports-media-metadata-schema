import type { CanonicalMatch, MatchStatus } from "../types/match";
import type { UpstreamAdapter } from "./types";
import { resolveCanonicalTeamId } from "./teamIdentity";

const PROVIDER_ID = "provider-beta";

/**
 * Fake upstream shape #2: an "events" style payload. Numeric id, a unix
 * timestamp, an integer status code, home/away team objects instead of an
 * array, and bestOf folded into a "bo5"-style format string.
 * See fixtures/upstream-provider-beta.match.json for a full example.
 */
interface ProviderBetaMatch {
  id: number;
  event_name: string;
  start_time_unix: number;
  status_code: number;
  format?: string;
  home_team: { id: string; display_name: string; tag: string; points: number };
  away_team: { id: string; display_name: string; tag: string; points: number };
}

/** provider-beta's integer status codes, mapped to the canonical MatchStatus enum. */
const STATUS_CODE_MAP: Record<number, MatchStatus> = {
  0: "scheduled",
  1: "postponed",
  2: "live",
  3: "final",
  4: "cancelled",
};

function isProviderBetaMatch(raw: unknown): raw is ProviderBetaMatch {
  if (typeof raw !== "object" || raw === null) return false;
  const r = raw as Record<string, unknown>;
  return (
    typeof r.id === "number" &&
    typeof r.start_time_unix === "number" &&
    typeof r.status_code === "number" &&
    typeof r.home_team === "object" &&
    r.home_team !== null &&
    typeof r.away_team === "object" &&
    r.away_team !== null
  );
}

/** Parses provider-beta's "bo5" / "bo3" format string into a bare integer. */
function parseBestOf(format: string | undefined): number | null {
  if (!format) return null;
  const match = /^bo(\d+)$/i.exec(format.trim());
  return match ? Number(match[1]) : null;
}

export const providerBetaAdapter: UpstreamAdapter = {
  id: PROVIDER_ID,
  canHandle: isProviderBetaMatch,
  normalize(raw: unknown): CanonicalMatch {
    if (!isProviderBetaMatch(raw)) {
      throw new TypeError("providerBetaAdapter.normalize() called with a payload it does not recognize");
    }
    return {
      id: `${PROVIDER_ID}:${raw.id}`,
      status: STATUS_CODE_MAP[raw.status_code] ?? "scheduled",
      startTime: new Date(raw.start_time_unix * 1000).toISOString(),
      bestOf: parseBestOf(raw.format),
      teams: [raw.home_team, raw.away_team].map((t) => ({
        teamId: resolveCanonicalTeamId(PROVIDER_ID, t.id),
        name: t.display_name,
        abbreviation: t.tag,
        score: t.points,
      })),
      source: { provider: PROVIDER_ID, externalId: String(raw.id) },
    };
  },
};
