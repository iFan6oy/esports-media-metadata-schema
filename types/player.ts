import type { Id } from "./common";

/**
 * Generic in-game role label, e.g. "duelist", "support", "igl", "flex".
 * Deliberately a plain string, not a union: role vocab is game-specific and
 * belongs to the consuming app, not this schema. Mirrors
 * schema/player.schema.json#/properties/role.
 */
export type PlayerRole = string;

/**
 * A competitor who plays under a public handle, optionally rostered to a
 * team. Mirrors schema/player.schema.json.
 */
export interface Player {
  id: Id;
  /** Public-facing gamertag / in-game name, e.g. "player_alpha". */
  handle: string;
  /** Real name, when public. Null/omitted when unknown or handle-only. */
  fullName?: string | null;
  /** References Team.id. Null when unrostered / a free agent. */
  teamId?: Id | null;
  role?: PlayerRole | null;
  /** Whether the player is currently active / competing. */
  active: boolean;
}
