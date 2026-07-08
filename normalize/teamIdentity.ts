/**
 * Cross-provider team identity resolution.
 *
 * Real normalization work usually needs this: two upstreams rarely agree on
 * an id for the same real-world team, so folding their payloads into one
 * canonical model means reconciling identity, not just reshaping fields.
 *
 * This is intentionally a small in-memory lookup for the demo. A real
 * implementation would back it with a table like
 * (canonical_team_id, provider, provider_team_id), maintained as new
 * providers get onboarded - see the README's "Design notes" section for why
 * that's out of scope here.
 */
const KNOWN_TEAM_ALIASES: Record<string, string> = {
  "provider-alpha:100": "team_nova",
  "provider-beta:nova": "team_nova",
  "provider-alpha:200": "team_ashen_wolves",
  "provider-beta:ashen-wolves": "team_ashen_wolves",
};

/**
 * Resolve a provider-specific team id to its canonical id.
 *
 * Falls back to a namespaced id (`${provider}:${externalTeamId}`) when the
 * pairing hasn't been taught to the map yet, so normalization never throws
 * on an unfamiliar team - it just can't merge it with other providers' view
 * of the same team until someone adds the alias.
 */
export function resolveCanonicalTeamId(provider: string, externalTeamId: string): string {
  const key = `${provider}:${externalTeamId}`;
  return KNOWN_TEAM_ALIASES[key] ?? key;
}
