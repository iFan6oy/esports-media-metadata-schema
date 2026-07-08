import assert from "node:assert/strict";
import { test } from "node:test";
import { buildValidators, readFixture } from "../scripts/lib/validators";
import type { CanonicalMatch } from "../types/match";
import type { Player } from "../types/player";
import type { PropLine } from "../types/prop";
import type { Team } from "../types/team";

test("sample teams satisfy the Team schema", () => {
  const { team: validateTeam } = buildValidators();
  const teams = readFixture<Team[]>("sample-teams.json");
  for (const team of teams) {
    assert.equal(validateTeam(team), true, JSON.stringify(validateTeam.errors));
  }
});

test("sample players satisfy the Player schema", () => {
  const { player: validatePlayer } = buildValidators();
  const players = readFixture<Player[]>("sample-players.json");
  for (const player of players) {
    assert.equal(validatePlayer(player), true, JSON.stringify(validatePlayer.errors));
  }
});

test("sample props satisfy the PropLine schema", () => {
  const { prop: validateProp } = buildValidators();
  const props = readFixture<PropLine[]>("sample-props.json");
  for (const prop of props) {
    assert.equal(validateProp(prop), true, JSON.stringify(validateProp.errors));
  }
});

test("expected canonical matches satisfy the Match schema", () => {
  const { match: validateMatch } = buildValidators();
  const expected = readFixture<Record<string, CanonicalMatch>>("expected-canonical-match.json");
  for (const match of Object.values(expected)) {
    assert.equal(validateMatch(match), true, JSON.stringify(validateMatch.errors));
  }
});

test("Team schema rejects an unknown property (additionalProperties: false)", () => {
  const { team: validateTeam } = buildValidators();
  const bad = { id: "t1", name: "Team Nova", abbreviation: "NVA", mascot: "wolf" };
  assert.equal(validateTeam(bad), false);
});

test("Match schema rejects a payload missing required fields", () => {
  const { match: validateMatch } = buildValidators();
  assert.equal(validateMatch({ id: "bad" }), false);
});

test("Player schema rejects a non-boolean active field", () => {
  const { player: validatePlayer } = buildValidators();
  const bad = { id: "p1", handle: "player_alpha", active: "yes" };
  assert.equal(validatePlayer(bad), false);
});

test("PropLine schema rejects a statType that is not snake_case", () => {
  const { prop: validateProp } = buildValidators();
  const bad = {
    id: "prop_x",
    playerId: "player_alpha",
    matchId: "provider-alpha:8231",
    statType: "Kills Per Map",
    line: 4.5,
  };
  assert.equal(validateProp(bad), false);
});
