/**
 * Documented common stat types. This is NOT an exhaustive enum: the JSON
 * Schema for statType (schema/common.schema.json#/definitions/statType) only
 * requires a snake_case string, so producers can introduce new values without
 * a schema change.
 *
 * Keep this list in sync with schema/stat-types.json - see "Keeping schema/
 * and types/ in sync" in the README.
 */
export const COMMON_STAT_TYPES = [
  "kills",
  "assists",
  "deaths",
  "headshots",
  "damage",
  "maps_won",
  "rounds_won",
  "first_bloods",
  "points",
  "rebounds",
  "goals",
] as const;

export type CommonStatType = (typeof COMMON_STAT_TYPES)[number];

/**
 * Open-ended stat type: editors autocomplete the common set, but any other
 * string is still assignable, so the taxonomy can grow without breaking
 * consumers. This is the `string & {}` widening trick - see
 * https://github.com/microsoft/TypeScript/issues/29729 for why the plain
 * union `CommonStatType | string` would collapse to `string` and lose
 * autocomplete.
 */
export type StatType = CommonStatType | (string & {});
