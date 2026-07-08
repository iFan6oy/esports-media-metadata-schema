/**
 * CLI: validates every fixture in fixtures/ against its JSON Schema in
 * schema/. Run with `npm run validate`.
 *
 * Exits 0 and prints a PASS line per fixture when everything is valid; exits
 * 1 and prints ajv's error details for anything that fails.
 */
import { buildValidators, formatErrors, readFixture } from "./lib/validators";
import type { CanonicalMatch } from "../types/match";
import type { Player } from "../types/player";
import type { PropLine } from "../types/prop";
import type { Team } from "../types/team";

interface Check {
  label: string;
  ok: boolean;
  detail?: string;
}

function main(): void {
  const validators = buildValidators();
  const checks: Check[] = [];

  const teams = readFixture<Team[]>("sample-teams.json");
  for (const team of teams) {
    const ok = validators.team(team);
    checks.push({ label: `team       ${team.id}`, ok, detail: ok ? undefined : formatErrors(validators.team) });
  }

  const players = readFixture<Player[]>("sample-players.json");
  for (const player of players) {
    const ok = validators.player(player);
    checks.push({ label: `player     ${player.id}`, ok, detail: ok ? undefined : formatErrors(validators.player) });
  }

  const props = readFixture<PropLine[]>("sample-props.json");
  for (const prop of props) {
    const ok = validators.prop(prop);
    checks.push({ label: `prop       ${prop.id}`, ok, detail: ok ? undefined : formatErrors(validators.prop) });
  }

  const expectedCanonical = readFixture<Record<string, CanonicalMatch>>("expected-canonical-match.json");
  for (const [key, match] of Object.entries(expectedCanonical)) {
    const ok = validators.match(match);
    checks.push({ label: `match      ${match.id} (${key})`, ok, detail: ok ? undefined : formatErrors(validators.match) });
  }

  for (const check of checks) {
    console.log(`${check.ok ? "PASS" : "FAIL"}  ${check.label}`);
    if (!check.ok && check.detail) console.log(check.detail);
  }

  const failed = checks.filter((c) => !c.ok);
  console.log(`\n${checks.length - failed.length}/${checks.length} fixtures valid`);

  if (failed.length > 0) {
    process.exitCode = 1;
  }
}

main();
