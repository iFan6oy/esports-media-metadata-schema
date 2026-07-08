import type { CanonicalMatch } from "../types/match";
import type { UpstreamAdapter } from "./types";
import { UnrecognizedUpstreamShapeError } from "./types";
import { providerAlphaAdapter } from "./providerAlpha";
import { providerBetaAdapter } from "./providerBeta";

/**
 * Registered adapters, tried in order. Add a new upstream by writing an
 * UpstreamAdapter (see normalize/types.ts) and pushing it here - normalize()
 * itself never has to change.
 */
export const adapters: UpstreamAdapter[] = [providerAlphaAdapter, providerBetaAdapter];

/**
 * Reconciles any registered upstream shape into the canonical Match model.
 * This is the one function the rest of an app would call; callers never need
 * to know how many upstreams exist or what their raw shapes look like.
 *
 * @throws {UnrecognizedUpstreamShapeError} if no adapter's canHandle() matches.
 */
export function normalize(raw: unknown): CanonicalMatch {
  for (const adapter of adapters) {
    if (adapter.canHandle(raw)) {
      return adapter.normalize(raw);
    }
  }
  throw new UnrecognizedUpstreamShapeError(raw);
}

export { providerAlphaAdapter } from "./providerAlpha";
export { providerBetaAdapter } from "./providerBeta";
export { resolveCanonicalTeamId } from "./teamIdentity";
export type { UpstreamAdapter } from "./types";
export { UnrecognizedUpstreamShapeError } from "./types";
