import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Ajv, { type AnySchema, type ValidateFunction } from "ajv";
import addFormats from "ajv-formats";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_DIR = path.resolve(__dirname, "../../schema");
const FIXTURES_DIR = path.resolve(__dirname, "../../fixtures");

function readJson<T>(filePath: string): T {
  return JSON.parse(readFileSync(filePath, "utf8")) as T;
}

// Resolve `name` inside `baseDir` and refuse anything that escapes it. These
// readers take a bare filename; without this guard a value like
// "../../secret.json" would read an arbitrary file. It is harmless with the
// hardcoded callers in this repo, but this file is meant to be copied into
// real projects where `name` may come from less-trusted input.
function resolveWithin(baseDir: string, name: string): string {
  const resolved = path.resolve(baseDir, name);
  if (resolved !== baseDir && !resolved.startsWith(baseDir + path.sep)) {
    throw new Error(`refusing to read outside the allowed directory: ${name}`);
  }
  return resolved;
}

/** Reads a *.schema.json file typed as an ajv AnySchema, ready for addSchema/compile. */
function readSchema(fileName: string): AnySchema {
  return readJson<AnySchema>(resolveWithin(SCHEMA_DIR, fileName));
}

export interface EntityValidators {
  player: ValidateFunction;
  team: ValidateFunction;
  match: ValidateFunction;
  prop: ValidateFunction;
}

/**
 * Builds a fresh Ajv instance, loads schema/common.schema.json (so the other
 * schemas' $ref to it resolves), then compiles the four entity schemas.
 *
 * Deliberately creates a new Ajv instance per call instead of sharing one
 * module-level instance: Ajv throws if you compile a schema whose $id it has
 * already registered, and a fresh instance sidesteps that regardless of how
 * many times, or from how many files, this gets called in one process.
 */
export function buildValidators(): EntityValidators {
  const ajv = new Ajv({ allErrors: true, strict: true });
  addFormats(ajv);

  ajv.addSchema(readSchema("common.schema.json"));

  return {
    player: ajv.compile(readSchema("player.schema.json")),
    team: ajv.compile(readSchema("team.schema.json")),
    match: ajv.compile(readSchema("match.schema.json")),
    prop: ajv.compile(readSchema("prop.schema.json")),
  };
}

/** Pretty-prints an ajv ValidateFunction's errors from its last run. */
export function formatErrors(validate: ValidateFunction): string {
  return (validate.errors ?? [])
    .map((e) => `    ${e.instancePath || "(root)"} ${e.message ?? "is invalid"}`)
    .join("\n");
}

/** Reads and parses a JSON fixture by filename from fixtures/. */
export function readFixture<T = unknown>(name: string): T {
  return readJson<T>(resolveWithin(FIXTURES_DIR, name));
}
