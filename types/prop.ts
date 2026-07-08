import type { Id } from "./common";
import type { StatType } from "./statType";

/**
 * A generic statistical over/under line for one player in one match. Not
 * tied to any sportsbook or provider. Mirrors schema/prop.schema.json.
 */
export interface PropLine {
  id: Id;
  /** References Player.id. */
  playerId: Id;
  /** References Match.id. */
  matchId: Id;
  statType: StatType;
  /** The numeric threshold, e.g. 4.5. */
  line: number;
  /** Display label for the over side. Defaults to "Over" if omitted. */
  overLabel?: string;
  /** Display label for the under side. Defaults to "Under" if omitted. */
  underLabel?: string;
}
