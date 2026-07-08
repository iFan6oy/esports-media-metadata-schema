import type { CanonicalMatch } from "../types/match";

/**
 * Contract every upstream-specific normalizer implements. The rest of the
 * app only ever calls normalize() in index.ts; adding a new upstream means
 * writing one of these and registering it, nothing else changes.
 */
export interface UpstreamAdapter {
  /** Short machine id for this upstream shape. Used for provenance and logs. */
  id: string;
  /** Cheap structural check: does this raw payload look like this adapter's shape? */
  canHandle(raw: unknown): boolean;
  /** Convert a raw payload already confirmed to match this shape into CanonicalMatch. */
  normalize(raw: unknown): CanonicalMatch;
}

/** Thrown by normalize() when no registered adapter recognizes the payload. */
export class UnrecognizedUpstreamShapeError extends Error {
  constructor(public readonly raw: unknown) {
    super("normalize(): no registered adapter recognized this payload shape");
    this.name = "UnrecognizedUpstreamShapeError";
  }
}
