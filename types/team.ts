import type { Id } from "./common";

/**
 * An organization or roster that competes as a unit. Mirrors
 * schema/team.schema.json.
 */
export interface Team {
  id: Id;
  /** Full display name, e.g. "Team Nova". */
  name: string;
  /** Short tag used in tight UI space, e.g. "NVA". */
  abbreviation: string;
  /** Generic region label, e.g. "NA", "EU", "APAC". Optional. */
  region?: string | null;
}
