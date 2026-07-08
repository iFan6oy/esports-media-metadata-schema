import assert from "node:assert/strict";
import { test } from "node:test";
import { normalize, providerAlphaAdapter, providerBetaAdapter } from "../normalize/index";
import { readFixture } from "../scripts/lib/validators";
import type { CanonicalMatch } from "../types/match";

test("normalize() reconciles provider-alpha's shape into the canonical model", () => {
  const raw = readFixture("upstream-provider-alpha.match.json");
  const expected = readFixture<Record<string, CanonicalMatch>>("expected-canonical-match.json").fromProviderAlpha;
  assert.deepEqual(normalize(raw), expected);
});

test("normalize() reconciles provider-beta's shape into the canonical model", () => {
  const raw = readFixture("upstream-provider-beta.match.json");
  const expected = readFixture<Record<string, CanonicalMatch>>("expected-canonical-match.json").fromProviderBeta;
  assert.deepEqual(normalize(raw), expected);
});

test("both providers agree on everything except provenance, for the same real-world match", () => {
  const fromAlpha = normalize(readFixture("upstream-provider-alpha.match.json"));
  const fromBeta = normalize(readFixture("upstream-provider-beta.match.json"));

  // id and source are provider-namespaced by design (see README "Design
  // notes"), so strip them before comparing the rest of the canonical shape.
  const { id: _idA, source: _sourceA, ...restA } = fromAlpha;
  const { id: _idB, source: _sourceB, ...restB } = fromBeta;

  assert.deepEqual(restA, restB, "status/startTime/bestOf/teams should be identical once normalized");
  assert.notEqual(fromAlpha.id, fromBeta.id, "match ids stay provider-namespaced; see README for why");
});

test("normalize() throws a clear error on an unrecognized shape", () => {
  assert.throws(() => normalize({ nonsense: true }), /no registered adapter recognized/);
});

test("each adapter only claims payloads shaped like its own upstream", () => {
  const alphaRaw = readFixture("upstream-provider-alpha.match.json");
  const betaRaw = readFixture("upstream-provider-beta.match.json");

  assert.equal(providerAlphaAdapter.canHandle(alphaRaw), true);
  assert.equal(providerAlphaAdapter.canHandle(betaRaw), false);

  assert.equal(providerBetaAdapter.canHandle(betaRaw), true);
  assert.equal(providerBetaAdapter.canHandle(alphaRaw), false);
});

test("team identity resolves to the same canonical id across both providers", () => {
  const fromAlpha = normalize(readFixture("upstream-provider-alpha.match.json"));
  const fromBeta = normalize(readFixture("upstream-provider-beta.match.json"));

  const alphaTeamIds = fromAlpha.teams.map((t) => t.teamId).sort();
  const betaTeamIds = fromBeta.teams.map((t) => t.teamId).sort();

  assert.deepEqual(alphaTeamIds, betaTeamIds);
  assert.deepEqual(alphaTeamIds, ["team_ashen_wolves", "team_nova"]);
});
