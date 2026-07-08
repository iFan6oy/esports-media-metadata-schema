import type { Id, IsoDateTime } from "./common";

/**
 * Canonical lifecycle state. Upstream-specific status vocab gets mapped down
 * to this set by the normalization adapter that reads it. Mirrors
 * schema/match.schema.json#/properties/status.
 */
export type MatchStatus = "scheduled" | "live" | "final" | "postponed" | "cancelled";

/**
 * One participant's slice of a Match, including its running score. Score
 * lives here rather than in a separate top-level structure, since a score is
 * only meaningful relative to a specific team.
 */
export interface MatchTeam {
  /** References Team.id. */
  teamId: Id;
  name: string;
  abbreviation: string;
  /** Maps/games/rounds won so far, in the unit implied by bestOf. */
  score: number;
}

/**
 * Provenance of a normalized record: which adapter produced it, and what id
 * the upstream used before normalization rewrote it.
 */
export interface MatchSource {
  /** Adapter id that produced this record, e.g. "provider-alpha". */
  provider: string;
  /** The raw id this match had in the upstream payload. */
  externalId: string;
}

/**
 * A single match or series between two or more teams. Mirrors
 * schema/match.schema.json.
 */
export interface Match {
  id: Id;
  status: MatchStatus;
  startTime: IsoDateTime;
  /** Max maps/games in the series, e.g. 3 or 5. Null when unknown or N/A. */
  bestOf?: number | null;
  teams: MatchTeam[];
  /** Populated by normalization adapters; absent for hand-authored data. */
  source?: MatchSource | null;
}

/**
 * The shape produced by normalize() in normalize/index.ts. Identical to
 * Match today; kept as its own alias so adapters have a stable, clearly
 * named contract to target even if Match later grows fields normalization
 * doesn't populate yet (analytics-only fields, for example).
 */
export type CanonicalMatch = Match;
