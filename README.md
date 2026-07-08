# esports-media-metadata-schema

Typed schemas and a normalization pattern for esports/sports metadata: one
clean model out of many messy upstreams.

This repo is a small, self-contained proof of a modeling approach, not a
product. It defines four entities that show up in basically any competitive
sport or esport (players, teams, matches, statistical lines), gives each one
a JSON Schema and a matching TypeScript type, and then shows the part that
actually matters in practice: reconciling two differently-shaped upstream
payloads into one canonical model.

Everything in `fixtures/` is invented. There is no real data source, league,
or provider wired into this repo, on purpose - see "Design notes" below.

## Entities

| Entity | Schema | Type | Fields |
|---|---|---|---|
| Player | [`schema/player.schema.json`](schema/player.schema.json) | [`types/player.ts`](types/player.ts) | `id`, `handle`, `fullName?`, `teamId?`, `role?`, `active` |
| Team | [`schema/team.schema.json`](schema/team.schema.json) | [`types/team.ts`](types/team.ts) | `id`, `name`, `abbreviation`, `region?` |
| Match | [`schema/match.schema.json`](schema/match.schema.json) | [`types/match.ts`](types/match.ts) | `id`, `status`, `startTime`, `teams[]` (each carrying its own `score`), `bestOf?`, `source?` |
| PropLine | [`schema/prop.schema.json`](schema/prop.schema.json) | [`types/prop.ts`](types/prop.ts) | `id`, `playerId`, `matchId`, `statType`, `line`, `overLabel?`, `underLabel?` |

`statType` is an open, generic taxonomy (`kills`, `assists`, `maps_won`,
`points`, ...) rather than a closed enum. The documented common set lives in
[`schema/stat-types.json`](schema/stat-types.json) and
[`types/statType.ts`](types/statType.ts); both the schema and the TypeScript
type accept values outside that set as long as they're snake_case, so the
taxonomy can grow (a new game, a new stat) without a breaking schema change.

Shared building blocks (`id`, `isoDateTime`, `statType`) live once in
[`schema/common.schema.json`](schema/common.schema.json) and are referenced
by `$ref` from the entity schemas, and once in
[`types/common.ts`](types/common.ts) / `types/statType.ts` on the TypeScript
side.

## The normalization pattern

The interesting part of any metadata pipeline usually isn't the shape of the
canonical model, it's turning several providers' idiosyncratic payloads into
that one shape without every downstream consumer needing to know how many
providers exist. This repo models that with an adapter pattern in
[`normalize/`](normalize/):

```ts
interface UpstreamAdapter {
  id: string;
  canHandle(raw: unknown): boolean;
  normalize(raw: unknown): CanonicalMatch;
}
```

Two fake adapters implement it:

- **`provider-alpha`** ([`normalize/providerAlpha.ts`](normalize/providerAlpha.ts)):
  a "scores feed" shape. Snake_case keys, a free-text `state` field, teams
  listed under `competitors`. Sample payload:
  [`fixtures/upstream-provider-alpha.match.json`](fixtures/upstream-provider-alpha.match.json).
- **`provider-beta`** ([`normalize/providerBeta.ts`](normalize/providerBeta.ts)):
  an "events" shape. Numeric id, a unix timestamp, an integer status code,
  separate `home_team` / `away_team` objects instead of an array, and
  `bestOf` folded into a `"bo5"`-style format string. Sample payload:
  [`fixtures/upstream-provider-beta.match.json`](fixtures/upstream-provider-beta.match.json).

Both fixtures describe the *same* fictional match (Team Nova vs. Ashen
Wolves), deliberately, so the point of normalizing is easy to see: run either
one through [`normalize()`](normalize/index.ts) and you get back the same
`status`, `startTime`, `bestOf`, and `teams` (down to the same canonical team
ids). Only the provenance differs:

```ts
import { normalize } from "./normalize";

const fromAlpha = normalize(providerAlphaPayload); // { id: "provider-alpha:8231", ... }
const fromBeta  = normalize(providerBetaPayload);  // { id: "provider-beta:90422", ... }
// fromAlpha and fromBeta agree on status/startTime/bestOf/teams; only
// `id` and `source` (which adapter, which raw external id) differ.
```

`normalize()` itself just tries each registered adapter's `canHandle()` in
order and hands off to the first match:

```ts
export function normalize(raw: unknown): CanonicalMatch {
  for (const adapter of adapters) {
    if (adapter.canHandle(raw)) return adapter.normalize(raw);
  }
  throw new UnrecognizedUpstreamShapeError(raw);
}
```

Adding a third provider means writing one more `UpstreamAdapter` and pushing
it into the `adapters` array in [`normalize/index.ts`](normalize/index.ts).
Nothing that calls `normalize()` has to change.

### Team identity resolution

The two fake providers don't just format the same match differently, they
also disagree on team ids (`provider-alpha` calls Team Nova `"100"`,
`provider-beta` calls it `"nova"`). Reconciling *identity*, not just shape,
is usually the harder half of normalization, so this repo includes a small
example of it: [`normalize/teamIdentity.ts`](normalize/teamIdentity.ts) is an
alias table keyed by `${provider}:${externalId}` that both adapters consult
before writing `teamId` into the canonical shape. That's why
`normalize(providerAlphaPayload).teams[0].teamId` and
`normalize(providerBetaPayload).teams[0].teamId` are both `"team_nova"`
rather than two different provider-prefixed strings.

## Repo layout

```
esports-media-metadata-schema/
  README.md
  LICENSE
  package.json
  tsconfig.json
  .gitignore
  schema/
    common.schema.json       shared $defs (id, isoDateTime, statType)
    player.schema.json
    team.schema.json
    match.schema.json
    prop.schema.json
    stat-types.json          documented statType reference list
  types/
    common.ts
    statType.ts
    player.ts
    team.ts
    match.ts
    prop.ts
    index.ts                 re-exports everything
  normalize/
    types.ts                 UpstreamAdapter interface + error type
    teamIdentity.ts           cross-provider team id resolution
    providerAlpha.ts          adapter #1 ("scores feed" shape)
    providerBeta.ts           adapter #2 ("events" shape)
    index.ts                  normalize(raw), adapter registry
  fixtures/
    upstream-provider-alpha.match.json
    upstream-provider-beta.match.json
    expected-canonical-match.json    what normalize() should produce for each
    sample-teams.json
    sample-players.json
    sample-props.json
  scripts/
    validate.ts               CLI: validates fixtures against schema/
    lib/validators.ts          shared ajv setup used by validate.ts and tests
  test/
    schema.test.ts             fixtures vs. schema, plus negative cases
    normalize.test.ts          adapter + normalize() behavior
```

## Getting started

Requires Node 20+.

```bash
npm install
npm run validate    # validate every fixture against schema/*.schema.json
npm test             # run the node:test suite (normalization + schema)
npm run typecheck    # tsc --noEmit
```

`npm run validate` prints a PASS/FAIL line per fixture and exits non-zero if
anything fails JSON Schema validation:

```
PASS  team       team_nova
PASS  team       team_ashen_wolves
PASS  player     player_alpha
...
PASS  match      provider-alpha:8231 (fromProviderAlpha)
PASS  match      provider-beta:90422 (fromProviderBeta)

9/9 fixtures valid
```

## Keeping schema/ and types/ in sync

The JSON Schema files and the TypeScript types describe the same four
entities on purpose, and nothing enforces that they agree beyond code review
and the tests in `test/`. In practice:

- Field names, optionality (`?`), and nullability should match 1:1. If a
  schema property is `"type": ["string", "null"]`, the TS field should be
  `field?: string | null` (or at least `string | null`), not just `string`.
- `schema/common.schema.json` and `types/common.ts` / `types/statType.ts` are
  the shared source of truth for cross-entity concepts (`id`, `isoDateTime`,
  `statType`). Change a constraint there first, then propagate.
- `schema/stat-types.json` and `types/statType.ts`'s `COMMON_STAT_TYPES` list
  the same common stat types in the same order. Adding a stat type is a
  two-file edit.
- `test/schema.test.ts` validates every fixture against the JSON Schema, so
  it will catch a fixture that drifted from the schema. It does **not**
  catch the schema and the TS type drifting from *each other* if no fixture
  exercises the difference - there's no automated JSON-Schema-to-TypeScript
  diff in this repo. For a larger project, generating one side from the
  other (e.g. with `json-schema-to-typescript`) instead of hand-maintaining
  both would remove this gap; it was left out here to keep the repo small
  and the schema/type mapping easy to read side by side.

## Design notes / non-goals

- **Generic on purpose.** No real league, sportsbook, or provider name
  appears anywhere in this repo. `provider-alpha` / `provider-beta` are
  placeholders for "any two upstreams with different shapes"; swap in real
  adapters without touching the canonical model or `normalize()`.
- **Score lives per-team, not in a separate structure.** `Match.teams[]`
  entries each carry their own `score`, instead of a parallel
  `{ [teamId]: number }` map, since a score is only meaningful relative to a
  specific team.
- **`statType` is a pattern, not an enum.** JSON Schema enums are closed by
  nature; a real metadata service will keep encountering new stat types as
  new games and leagues get added, so `statType` is validated by shape
  (`^[a-z][a-z0-9_]*$`) with a documented, non-exhaustive common set instead.
- **Match-level identity resolution is intentionally out of scope.** This
  repo resolves *team* identity across providers (see above) because it's a
  simple, explicit alias table. Resolving *match* identity across
  providers, that is, knowing `provider-alpha`'s match `"8231"` and
  `provider-beta`'s match `"90422"` are the same real-world event without
  being told, generally needs fuzzy matching on teams + start time + league,
  plus a confidence threshold and a human review path for near-misses. That's
  a real subsystem, not a schema concern, so `Match.id` stays
  provider-namespaced (`"provider-alpha:8231"`) and `Match.source` records
  which provider and external id produced each record.
- **No database, no HTTP layer.** This repo is schemas, types, and a pure
  in-memory normalization function on purpose. Wiring it to a real upstream
  or a real store is a separate concern left to whatever consumes this
  package.

## License

MIT, see [LICENSE](LICENSE).
