/**
 * Opaque identifier, unique within its entity type. Mirrors
 * schema/common.schema.json#/definitions/id.
 */
export type Id = string;

/**
 * ISO 8601 timestamp string, UTC recommended (e.g. "2026-07-10T18:00:00.000Z").
 * Mirrors schema/common.schema.json#/definitions/isoDateTime.
 */
export type IsoDateTime = string;
